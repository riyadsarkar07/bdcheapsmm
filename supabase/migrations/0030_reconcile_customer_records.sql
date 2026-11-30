-- Preserve both sources. A failed public listing fetch preserves its last observation.
create function public.sync_refill_evidence(p_provider uuid,p_flags jsonb,p_checked_at timestamptz,p_website jsonb)
returns integer language plpgsql set search_path = public as $$
declare n integer; extra integer;
begin
  perform id from providers where id=p_provider and (refill_checked_at is null or refill_checked_at<p_checked_at) for update;
  if not found then return 0; end if;
  n := public.sync_refill_flags(p_provider,p_flags,p_checked_at);
  with next_meta as (
    select s.id, (coalesce(s.meta,'{}') - 'refill_api_missing')
      || case when p_flags ? s.provider_service_id then '{}'::jsonb else '{"refill_api_missing":true}'::jsonb end
      as base, s.provider_service_id as ref from services s where s.provider_id=p_provider
  ), computed as (
    select id, case when p_website is null then base else
      (base - 'website_refill') || jsonb_strip_nulls(jsonb_build_object('website_refill',p_website->ref)) end as meta from next_meta
  )
  update services s set meta=c.meta from computed c where s.id=c.id and s.meta is distinct from c.meta;
  get diagnostics extra=row_count;
  return n+extra;
end;
$$;
revoke all on function public.sync_refill_evidence(uuid,jsonb,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.sync_refill_evidence(uuid,jsonb,timestamptz,jsonb) to service_role;

create or replace function public.adjust_balance(target_user_id uuid, amount numeric, description text, admin_id uuid, tx_type public.transaction_type default 'adjustment')
returns void language plpgsql security definer set search_path='' as $$
declare wallet public.profiles;
begin
  if auth.uid() is distinct from admin_id or not exists(select from public.profiles where id=admin_id and role='admin' and status='active') then
    raise exception 'Forbidden';
  end if;
  update public.profiles set balance=balance+amount where id=target_user_id and balance+amount>=0 returning * into wallet;
  if not found then raise exception 'Account missing or insufficient balance'; end if;
  insert into public.transactions(user_id,type,amount,currency,balance_after,description,reference_type,meta)
  values(wallet.id,tx_type,amount,wallet.currency,wallet.balance,coalesce(description,'Balance adjustment'),'profiles',jsonb_build_object('admin_id',admin_id));
  insert into public.logs(user_id,action,entity_type,entity_id,description,meta)
  values(admin_id,'balance_adjust','profiles',wallet.id::text,coalesce(description,'Balance adjustment'),jsonb_build_object('amount',amount,'currency',wallet.currency));
end;
$$;

-- Only repair verified adjustments recorded after wallet currencies became fixed.
update public.transactions t set currency=p.currency,meta=coalesce(t.meta,'{}')||jsonb_build_object('previous_currency',t.currency)
from public.profiles p where p.id=t.user_id and t.reference_type='profiles' and t.type='adjustment'
and t.id in ('429f3527-7c9e-4333-a257-ed4a05e646e6','2a9548af-0ba6-43c8-a94c-daab3edbdd73')
and t.currency='BDT' and p.currency='USD';

-- Restore only unambiguous, acknowledged order references, scoped to the original provider.
with evidence as (
 select o.id,o.provider_id,min(l.meta->>'provider_order_id') ref from public.orders o join public.logs l
 on l.entity_type='orders' and l.entity_id=o.id::text and l.action='order_create'
 where o.provider_order_id is null and o.provider_id is not null and l.meta->>'provider_submitted'='true'
 and l.meta->>'provider_order_id' ~ '^[0-9]+$'
 group by o.id,o.provider_id having count(distinct l.meta->>'provider_order_id')=1
), unique_refs as (
 select *,count(*) over(partition by provider_id,ref) uses from evidence
)
update public.orders o set provider_order_id=e.ref from unique_refs e where e.uses=1 and o.id=e.id
and o.provider_order_id is null and not exists(select from public.orders existing where existing.provider_id=e.provider_id and existing.provider_order_id=e.ref);
