"use client";

import { CustomerText } from "@/components/customer-language";
import * as React from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { cn, formatCurrency, formatUsd } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Search,
  Clock,
  ArrowRight, Check,
  Heart,
  HeartOff,
  Hash,
  Layers,
  LayoutGrid,
  ChevronDown,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PlatformLogo } from "@/components/platform-logo";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";
import { targetExample } from "@/lib/order-link";
import { useCustomerText } from "@/components/customer-language";
import { refillTerms } from "@/lib/refill-terms";
import { OrderForm } from "@/components/services/order-form";
import {
  PLATFORMS,
  OTHER_PLATFORM,
  PLATFORM_LABELS,
  detectPlatform,
} from "@/lib/pricing";
import type { Category, Json } from "@/lib/types/database";

const PAGE_SIZE = 40;
const UNCATEGORIZED = "__uncategorized__";

type ServiceRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  min_quantity: number;
  max_quantity: number;
  average_time: string | null;
  type: string | null;
  is_active: boolean;
  is_featured: boolean;
  provider_service_id: string | null;
  meta: Json | null;
  category_id: string | null;
  categories?: { name: string | null; slug: string | null; icon: string | null } | null;
  providers?: { id: string; name: string } | null;
  favorites?: { user_id: string }[];
};

type SelectedService = ServiceRow;

function parseMeta(meta: Json | null): Record<string, unknown> {
  if (meta && typeof meta === "object" && !Array.isArray(meta)) {
    return meta as Record<string, unknown>;
  }
  return {};
}

function yesNo(value: unknown): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === "1" || value === 1 || value === "true" || value === true) return "Yes";
  if (value === "0" || value === 0 || value === "false" || value === false) return "No";
  return "—";
}

export function ServicesBrowser() {
  const reduced = useReducedMotion();
  const t = useCustomerText();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const supabase = createClient();

  const platform = searchParams.get("p") ?? "all";
  const category = searchParams.get("category");

  const [units,setUnits]=React.useState(searchParams.get("units")||""),[budget,setBudget]=React.useState(searchParams.get("budget")||"");
  const [recent,setRecent]=React.useState<{name:string;id:string}[]>([]);
  const [search, setSearch] = React.useState(searchParams.get("q") ?? "");
  const [debouncedSearch, setDebouncedSearch] = React.useState(search);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [kind, setKind] = React.useState(searchParams.get("kind") ?? "");
  const [refillOnly, setRefillOnly] = React.useState(searchParams.get("refill") === "1");
  const [savedOnly, setSavedOnly] = React.useState(searchParams.get("saved") === "1");
  const [descending, setDescending] = React.useState(searchParams.get("desc") === "1");
  const [limit, setLimit] = React.useState(Math.min(1000, Math.max(PAGE_SIZE, Number(searchParams.get("limit")) || PAGE_SIZE)));
  const detailRef = React.useRef<HTMLDivElement>(null);
  const servicesRef = React.useRef<HTMLDivElement>(null);
  const prevCategory = React.useRef<string | null>(category);

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const [comparison, setComparison] = React.useState<ServiceRow[]>([]);
  const comparisonRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (comparison.length === 2) comparisonRef.current?.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
  }, [comparison.length, reduced]);
  const filters = JSON.stringify([platform, category, kind, refillOnly, savedOnly, descending, debouncedSearch]);
  const previousFilters = React.useRef(filters);
  React.useEffect(() => {
    if (filters === previousFilters.current) return;
    previousFilters.current = filters;
    setLimit(PAGE_SIZE);
    setSelectedId(null);
  }, [filters]);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      return (data ?? []) as Category[];
    },
  });

  // Group categories under their detected platform so the drilldown is driven
  // by real rows in the `categories` table (never fabricated).
  const platformGroups = React.useMemo(() => {
    const groups = new Map<string, Category[]>();
    for (const cat of categories ?? []) {
      const slug = detectPlatform(cat.name, cat.slug);
      const list = groups.get(slug) ?? [];
      list.push(cat);
      groups.set(slug, list);
    }
    return groups;
  }, [categories]);

  // Platforms that actually have categories, in display order.
  const visiblePlatforms = React.useMemo(
    () => PLATFORMS.filter((p) => (platformGroups.get(p.slug)?.length ?? 0) > 0),
    [platformGroups]
  );
  const otherCount = platformGroups.get(OTHER_PLATFORM)?.length ?? 0;

  const activeCategories = platform === "all" ? [] : (platformGroups.get(platform) ?? []);

  const { data: profile } = useQuery({
    queryKey: ["profile-balance"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("id, balance, currency")
        .eq("id", auth.user.id)
        .maybeSingle();
      return data;
    },
    staleTime: 15_000,
    refetchInterval: 15_000,
  });

  React.useEffect(()=>{try{setRecent(JSON.parse(localStorage.getItem("recent:"+profile?.id)||"[]"));}catch{}},[profile?.id]);
  const { data: services, isLoading, isError } = useQuery({
    queryKey: ["services",units,budget, platform, category, debouncedSearch, limit, activeCategories.map(c => c.id), kind, refillOnly, savedOnly, descending, profile?.id],
    enabled: (platform === "all" || Boolean(category) || activeCategories.length > 0) && (!savedOnly || !!profile?.id),
    queryFn: async () => {
      let q = supabase
        .from("services")
        .select(
          "id, name, slug, description, price, min_quantity, max_quantity, average_time, type, is_active, is_featured, provider_service_id, meta, category_id, categories(name, slug, icon), providers(id, name)" + (savedOnly ? ", favorites!inner(user_id)" : ", favorites(user_id)")
        )
        .eq("is_active", true);

      if (category === UNCATEGORIZED) {
        q = q.is("category_id", null);
      } else if (category) {
        q = q.eq("category_id", category);
      }

      if (platform !== "all" && !category) q = q.in("category_id", activeCategories.map(c => c.id));
      if (kind) q = q.eq("type", kind);
      if (refillOnly) q = q.in("meta->>refill", ["true", "1", "yes", "Yes"])
        .or("meta->>website_refill.is.null,meta->>website_refill.eq.true")
        .or("meta->>refill_api_missing.is.null,meta->>refill_api_missing.eq.false");
      if (profile?.id) q = q.eq("favorites.user_id", profile.id);
      if(debouncedSearch)q=/^#?\d+$/.test(debouncedSearch.trim())?q.eq("provider_service_id",debouncedSearch.trim().replace(/^#/,"")):q.ilike("name",`%${debouncedSearch}%`);
      if(+units>0){q=q.lte("min_quantity",+units).gte("max_quantity",+units);if(+budget>0)q=q.gte("price",5/+units).lt("price",(Math.floor((+budget*100+1e-8)/126)+0.5)*10/+units);}
      q = q.order("price", { ascending: !descending }).order("id").limit(limit);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as ServiceRow[];
    },
    staleTime: 0,
    refetchOnMount: "always",
  });

  // After a category is selected, smooth-scroll to the services section once its
  // services have loaded so the results are in view without jumping to the top.
  // Only scrolls on a real category selection (not on mount or search changes).
  React.useEffect(() => {
    if (!category) {
      prevCategory.current = null;
      return;
    }
    if (prevCategory.current === category || isLoading) return;
    prevCategory.current = category;
    const raf = requestAnimationFrame(() => {
      servicesRef.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(raf);
  }, [category, isLoading, reduced]);

  // The selection always comes from the loaded list (which now includes the
  // provider embed), so derive it instead of issuing a second DB query.
  const selected = selectedId
    ? (services?.find((s) => s.id === selectedId) ?? null)
    : null;
  function setFilter(next: { p?: string; category?: string | null }) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("focus");
    params.delete("limit");
    if (next.p) params.set("p", next.p);
    else if (next.p === "") params.delete("p");
    if (next.category) params.set("category", next.category);
    else if (next.category === null) params.delete("category");
    // Keep the current scroll position when the filter changes so selecting a
    // category shows its services in place instead of jumping to the top.
    router.push(`/services?${params.toString()}`, { scroll: false });
  }

  async function toggleFavorite(serviceId: string, isFavorite: boolean) {
    const uid = profile?.id;
    if (!uid) return;
    const result = isFavorite
      ? await supabase.from("favorites").delete().eq("user_id", uid).eq("service_id", serviceId)
      : await supabase.from("favorites").upsert({ user_id: uid, service_id: serviceId }, { onConflict: "user_id,service_id", ignoreDuplicates: true });
    if (result.error) { toast.error(t("Could not update favorites.")); return; }
    await queryClient.invalidateQueries({ queryKey: ["services"] });
  }

  function selectService(service: ServiceRow) {
    if(profile?.id){const next=[{id:service.id,name:service.name},...recent.filter(v=>v.id!==service.id)].slice(0,5);
      setRecent(next);try{localStorage.setItem("recent:"+profile.id,JSON.stringify(next));}catch{}}
    if (window.matchMedia("(max-width: 767px)").matches) {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries({ q: search,units,budget, kind, refill: refillOnly ? "1" : "", saved: savedOnly ? "1" : "", desc: descending ? "1" : "", limit: String(limit), focus: service.id })) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      const back = "/services?" + params.toString();
      window.history.replaceState(window.history.state, "", back);
      router.push("/services/" + service.id + "?back=" + encodeURIComponent(back));
      return;
    }
    setSelectedId(service.id);
    requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" }));
  }

  const focus = searchParams.get("focus");
  const restoredFocus = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (focus && focus !== restoredFocus.current && services?.some(service => service.id === focus)) {
      restoredFocus.current = focus;
      document.getElementById("service-" + focus)?.scrollIntoView({ block: "center" });
    }
  }, [focus, services]);

  const hasMore = (services?.length ?? 0) >= limit;

  const selectedPlatform = selected?.categories
    ? detectPlatform(selected.categories.name, selected.categories.slug)
    : platform;

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Services"
        description="Pick a platform and service, enter your link and quantity — we handle the rest."
      >
        <Badge variant="info" className="text-sm">
          <CustomerText value="Balance:" /> {profile ? formatBalance(profile.balance, profile.currency) : "..."}
        </Badge>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <select aria-label={t("Service type")} className="rounded-md border bg-background p-2" value={kind} onChange={e => setKind(e.target.value)}>
          <option value="">{t("All service types")}</option>
          {["followers","subscribers","views","likes","comment","shares","mentions","reviews","mix","other"].map(k => <option key={k} value={k}>{t(k)}</option>)}
        </select>
        <select className="rounded-md border bg-background p-2" aria-label={t("Sort by price")} value={descending ? "high" : "low"} onChange={e => setDescending(e.target.value === "high")}>
          <option value="low">{t("Lowest price first")}</option><option value="high">{t("Highest price first")}</option>
        </select>
        <label><input type="checkbox" checked={refillOnly} onChange={e=>setRefillOnly(e.target.checked)} /> {t("Provider supports refill")}</label>
        <label><input type="checkbox" checked={savedOnly} onChange={e=>setSavedOnly(e.target.checked)} /> {t("My favorites")}</label>
      </div>
      <div className="mb-4 flex flex-wrap gap-3 text-sm"><label>{t("Quantity")}<Input type="number" min="1" value={units} onChange={e=>setUnits(e.target.value)}/></label><label>{t("Budget (BDT)")}<Input type="number" min="0" disabled={!Number(units)} value={budget} onChange={e=>setBudget(e.target.value)}/></label></div>
      {!!recent.length&&<details className="mb-3"><summary>{t("Recently viewed")}</summary>{recent.map(v=><a key={v.id} className="block text-primary" href={"/services/"+v.id}>{v.name}</a>)}</details>}
      <details className="mb-4 rounded border p-3"><summary>{t("First order guide")}</summary><p>{t("Choose a service, enter quantity and a public link, confirm the wallet charge, then track delivery in My Orders.")}</p></details>
      {/* Platform menu: pick a platform to browse its services */}
      <div className="mb-6">
        <p className="eyebrow mb-3"><CustomerText value="Browse by platform" /></p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          <PlatformTile
            active={platform === "all"}
            icon={<LayoutGrid className="h-5 w-5" />}
            name={t("All services")}
            onClick={() => setFilter({ p: "", category: null })}
          />
          {visiblePlatforms.map((p) => (
            <PlatformTile
              key={p.slug}
              active={platform === p.slug}
              slug={p.slug}
              name={p.name}
              onClick={() =>
                platform === p.slug
                  ? setFilter({ p: "", category: null })
                  : setFilter({ p: p.slug, category: null })
              }
            />
          ))}
          {otherCount > 0 ? (
            <PlatformTile
              active={platform === OTHER_PLATFORM}
              icon={<Layers className="h-5 w-5" />}
              name="Other"
              onClick={() =>
                platform === OTHER_PLATFORM
                  ? setFilter({ p: "", category: null })
                  : setFilter({ p: OTHER_PLATFORM, category: null })
              }
            />
          ) : null}
        </div>
      </div>

      {/* Expanded platform panel (accordion) */}
      <AnimatePresence mode="wait">
        {platform !== "all" ? (
          <motion.div
            key={platform}
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="glass-card mb-6 rounded-xl p-4">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-bg text-white shadow">
                  <PlatformLogo slug={platform} className="h-4 w-4" color="white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-tight">
                    {PLATFORM_LABELS[platform] ?? platform}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {activeCategories.length}{" "}
                    {activeCategories.length === 1 ? "category" : "categories"}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </div>

              {activeCategories.length > 0 || platform === OTHER_PLATFORM ? (
                <div className="max-w-md">
                  <Select
                    value={category ?? ""}
                    onValueChange={(value) => setFilter({ category: value || null })}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={`Select ${PLATFORM_LABELS[platform] ?? "platform"} category`}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {activeCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                      {platform === OTHER_PLATFORM ? (
                        <SelectItem value={UNCATEGORIZED}>Uncategorized</SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No categories for this platform.
                </p>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Search + result meta */}
      <div ref={servicesRef} className="mb-5 scroll-mt-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("Search name or service ID")}
              className="pl-9 pr-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search services"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Clear search"
              >
                <CustomerText value="Clear" />
              </button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            {isLoading
              ? "Loading services..."
              : `${services?.length ?? 0} service${(services?.length ?? 0) === 1 ? "" : "s"} shown`}
          </p>
        </div>
      </div>

      {/* Selected service: order form (left) + details (right) on desktop, stacked on mobile */}
      {selected ? (
        <div ref={detailRef} className="mb-8 grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <a href={"/services/"+selected.id} className="text-sm text-primary underline">{t("Order multiple links")}</a>
            <OrderForm userId={profile?.id??""} serviceType={selected.type}
              key={selected.id}
              providerServiceId={selected.provider_service_id}
              serviceId={selected.id}
              serviceName={selected.name}
              refillLabel={refillTerms(selected.meta, selected.name, selected.description ?? "").label}
              pricePerUnit={Number(selected.price)}
              minQuantity={selected.min_quantity}
              maxQuantity={selected.max_quantity}
              balance={profile?.balance ?? 0}
              currency={profile?.currency ?? "BDT"}
              platform={selectedPlatform}
              linkPlaceholder={targetExample(selectedPlatform, selected.type)}
              averageTime={selected.average_time}
            />
          </div>
          <div className="lg:col-span-3">
            <ServiceDetails service={selected} platform={selectedPlatform} />
          </div>
        </div>
      ) : null}

      {comparison.length > 0 && <section ref={comparisonRef} aria-live="polite" className="glass-card my-4 p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{t("Compare services")} ({comparison.length}/2)</h2>
          <Button size="sm" variant="ghost" onClick={() => setComparison([])}>{t("Clear")}</Button></div>
        {comparison.length === 1 && <p className="mb-2 text-sm">{t("Select a second service")}</p>}
        <table className="w-full table-fixed text-left text-sm"><thead><tr><th scope="col">{t("Service")}</th>{comparison.map(item => <th className="break-words p-2 align-top" key={item.id}>{item.name}</th>)}</tr></thead>
          <tbody>{["per 1,000","Minimum","Refill"].map((label, i) => <tr className="border-t" key={label}><th scope="row">{t(label)}</th>
            {comparison.map(item => <td className="break-words p-2" key={item.id}>{[formatUsd(item.price, 4), item.min_quantity.toLocaleString(), t(refillTerms(item.meta,item.name,item.description ?? "").short)][i]}</td>)}</tr>)}</tbody></table>
      </section>}
      {/* Service list */}
      {platform !== "all" && !category && activeCategories.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium text-muted-foreground">
            Select a category above to browse{" "}
            {PLATFORM_LABELS[platform] ?? "this platform"} services.
          </p>
        </div>
      ) : isError ? <p role="alert">{t("Could not load services.")}</p> : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : (services ?? []).length === 0 ? (
        <EmptyState
          title="No services found"
          description="Try a different platform, category or search term."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(services ?? []).map((service, index) => {
            const isFavorite = !!profile?.id && !!service.favorites?.some(f => f.user_id === profile.id);
            const isSelected = selectedId === service.id;
            const servicePlatform = detectPlatform(service.categories?.name, service.categories?.slug);
            return (
              <motion.div
                id={"service-" + service.id}
                key={service.id}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(index * 0.01, 0.3) }}
                className={cn(
                  "glass-card group flex flex-col p-4 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-elevated sm:p-5",
                  isSelected && "border-primary ring-2 ring-primary/50"
                )}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                      <PlatformLogo slug={servicePlatform} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {PLATFORM_LABELS[servicePlatform] ?? servicePlatform}{service.provider_service_id && ` · #${service.provider_service_id}`}
                      </p>
                      {service.is_featured ? (
                        <Badge variant="info" className="mt-0.5 px-1.5 py-0 text-[9px]">Featured</Badge>
                      ) : null}
                    </div>
                  </div>
                  <button
                    disabled={!profile?.id}
                    onClick={() => toggleFavorite(service.id, isFavorite)}
                    className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-rose-500"
                    aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                    aria-pressed={isFavorite}
                  >
                    {isFavorite ? (
                      <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                    ) : (
                      <HeartOff className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug">{service.name}</h3>

                {service.name.includes("|")&&<details className="text-xs"><summary>{t("Service codes")}</summary>{service.name.split("|").map(x=>x.trim().toUpperCase()).filter(v=>/^(R\d+|NR|HQ|[0-9.]+K\/D)$/.test(v)).map((v,i)=><p key={i}>{v} · {v==="NR"?t("No refill (provider label)"):v==="HQ"?t("High quality (provider label)"):v.startsWith("R")?v.slice(1)+" "+t("advertised refill days"):v.split("K")[0]+" "+t("thousand per day (advertised)")}</p>)}{service.description}</details>}
                <p className="mt-2 text-xl font-bold tabular-nums text-primary">{formatUsd(service.price, 4)}
                  <span className="ml-1 text-xs font-medium text-muted-foreground">{t("per 1,000")}</span>
                </p>
                <p className="mb-4 mt-1 text-sm text-muted-foreground">
                  {t("Minimum")} {service.min_quantity.toLocaleString()}</p>
                <details className="mb-3 text-xs"><summary className="cursor-pointer font-semibold text-primary">{t("Refill")} · {t(refillTerms(service.meta, service.name, service.description ?? "").short)}</summary>
                  <p className="mt-1">{t(refillTerms(service.meta, service.name, service.description ?? "").label)}</p></details>

                <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
                  <Button size="sm" variant="ghost" aria-pressed={comparison.some(s => s.id === service.id)}
                    disabled={comparison.length === 2 && !comparison.some(s => s.id === service.id)}
                    onClick={() => setComparison(items => items.some(s => s.id === service.id) ? items.filter(s => s.id !== service.id) : [...items,service].slice(0,2))}>
                    {t(comparison.some(s => s.id === service.id) ? "Remove" : "Compare")}</Button>
                  <button className="text-xs underline" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+"/services/"+service.id);toast.success(t("Copied"));}catch{toast.error(t("Could not copy link"));}}}>{t("Share")}</button>
                  <Button
                    size="sm"
                    aria-pressed={isSelected}
                    variant={isSelected ? "gradient" : "outline"}
                    onClick={() => selectService(service)}
                  >
                    {t(isSelected ? "Selected" : "Order")}
                    {isSelected ? <Check className="size-4" /> : <ArrowRight className="size-4" />}
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {hasMore ? (
        <div className="mt-6 flex justify-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
            <CustomerText value="Load more services" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function PlatformTile({
  active,
  slug,
  icon,
  name,
  onClick,
}: {
  active: boolean;
  slug?: string;
  icon?: React.ReactNode;
  name: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-all sm:p-4",
        active
          ? "gradient-bg border-transparent text-white shadow-lg"
          : "glass-card hover:-translate-y-0.5 hover:shadow-md"
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg sm:h-10 sm:w-10",
          active ? "bg-white/20 text-white" : "bg-muted/70 text-primary"
        )}
      >
        {slug ? (
          <PlatformLogo slug={slug} className="h-5 w-5" color={active ? "white" : undefined} />
        ) : (
          icon
        )}
      </div>
      <span className="line-clamp-2 text-[11px] font-semibold leading-tight sm:text-xs">
        {name}
      </span>
    </button>
  );
}

function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b py-2 last:border-0">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className={cn("min-w-0 text-right text-sm font-medium", mono && "font-mono text-xs")}>
        {value}
      </span>
    </div>
  );
}

function ServiceDetails({
  service,
  platform,
}: {
  service: SelectedService;
  platform: string;
}) {
  const meta = parseMeta(service.meta);
  const refill = refillTerms(service.meta, service.name, service.description ?? "").label;
  const cancel = yesNo(meta.cancel);
  const drop = yesNo(meta.drop);
  const driptype =
    typeof meta.driptype === "string" && meta.driptype ? meta.driptype : null;
  const speed = driptype ?? null;
  const guarantee =
    typeof meta.guarantee === "string" && meta.guarantee ? meta.guarantee : null;
  const quality =
    typeof meta.quality === "string" && meta.quality
      ? meta.quality
      : typeof meta.speed === "string" && meta.speed
        ? meta.speed
        : null;

  return (
    <div className="glass-card rounded-xl p-6">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl gradient-bg text-white shadow-lg">
          <PlatformLogo slug={platform} className="h-5 w-5" color="white" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {PLATFORM_LABELS[platform] ?? platform}
          </p>
          <h2 className="text-lg font-bold leading-snug">{service.name}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Provider: {service.providers?.name ?? "—"}
          </p>
        </div>
      </div>

      <div className="grid gap-x-6 sm:grid-cols-2">
        <div>
          <DetailRow
            label="Service ID"
            value={service.provider_service_id ?? "—"}
            mono
          />
          <DetailRow label="Rate / 1k" value={formatUsd(service.price)} />
          <DetailRow
            label="Min – Max"
            value={`${service.min_quantity.toLocaleString()} – ${service.max_quantity.toLocaleString()}`}
          />
          <DetailRow label="Start Time" value={service.average_time ?? "—"} />
          <DetailRow label="Speed" value={speed ?? "—"} />
          <DetailRow label="Guarantee" value={guarantee ?? "—"} />
        </div>
        <div>
          <DetailRow label="Refill" value={refill} />
          <DetailRow label="Cancel" value={cancel} />
          <DetailRow label="Drop" value={drop} />
          <DetailRow label="Quality" value={quality ?? "—"} />
          <DetailRow label="Type" value={service.type ?? "—"} />
          <DetailRow
            label="Example Link"
            value={
              <span className="block max-w-[240px] truncate text-xs text-muted-foreground">
                {targetExample(platform, service.type)}
              </span>
            }
          />
        </div>
      </div>

      {service.description ? (
        <div className="mt-4 rounded-lg bg-muted/50 p-3">
          <p className="whitespace-pre-line text-sm text-muted-foreground">{service.description}</p>
        </div>
      ) : (
        <div className="mt-4 rounded-lg bg-muted/50 p-3">
          <p className="text-sm text-muted-foreground">No description available.</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="secondary">
          <Hash className="mr-1 h-3 w-3" /> {service.type ?? "standard"}
        </Badge>
        {service.is_featured ? <Badge variant="info">Featured</Badge> : null}
      </div>
    </div>
  );
}

function formatBalance(balance: number, currency: string): string {
  if (currency === "BDT") {
    return "৳" + balance.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  return balance.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " " + currency;
}
