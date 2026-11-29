import { CustomerDate, CustomerNumber, CustomerText } from "@/components/customer-language";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/guards";
import { ChangeHighlight } from "@/components/dashboard/change-highlight";
import styles from "@/components/dashboard/overview.module.css";
import { CategoryIcon } from "@/components/category-icon";
import { refillDeadline } from "@/lib/customer-order";
import { refillBlock } from "@/lib/refill-eligibility";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { OrderStatusBadge, TransactionTypeBadge } from "@/components/status-badges";
import { AnimatedNumber } from "@/components/animated-number";
import { MiniAreaChart, type ChartPoint } from "@/components/dashboard/mini-area-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Wallet,
  ShoppingBag,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Plus, ArrowDownLeft, ArrowUpRight, ListOrdered, CircleAlert,
  Layers,
  TrendingUp,
  Megaphone,
} from "lucide-react";
import { formatUsd, formatCurrency, formatDateTime, truncate } from "@/lib/utils";
import type { OrderStatus, TransactionType } from "@/lib/types/database";

export const revalidate = 0;

/** Log a Supabase error server-side only (message + code, never row data). */
function logQueryError(scope: string, error: { message: string; code?: string } | null) {
  if (!error) return;
  console.error(`[dashboard] ${scope} query failed: ${error.code ?? "unknown"} - ${error.message}`);
}

export default async function DashboardPage() {
  const { user, error } = await requireUser();
  if (error || !user) return null;

  const supabase = await createClient();

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const sevenDaysAgo = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 6
  ).toISOString();

  const [
    ordersRes,
    todayOrdersRes,
    pendingRes,
    processingRes,
    completedRes,
    cancelledRes,
    spendingRes,
    recentOrdersRes,
    weekSpendingRes,
    walletActivityRes,
    noticesRes,
    activeOrdersRes,
    favoritesRes,
    correctionRes,
  ] = await Promise.all([
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", startOfToday),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "pending"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id).in("status", ["processing", "in_progress"]),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "completed"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "cancelled"),
    supabase.from("transactions").select("amount").eq("user_id", user.id).eq("type", "order_deduction"),
    supabase
      .from("orders")
      .select("id, order_number, provider_order_id, provider_status:provider_response->>status, checked_at:provider_response->>panel_checked_at, provider_response, provider_id, provider_refill_status, refill_claimed_at, refill_count, service_id, services(name,meta,description,categories(icon)), remain, quantity, price, status, created_at, currency")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("transactions")
      .select("amount, created_at")
      .eq("user_id", user.id)
      .eq("type", "order_deduction")
      .gte("created_at", sevenDaysAgo),
    supabase
      .from("transactions")
      .select("id, type, amount, description, created_at, currency")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("notices")
      .select("id, title, body, category, published_at")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(3),
    supabase.from("orders").select("id,order_number,status,provider_order_id,provider_status:provider_response->>status,checked_at:provider_response->>panel_checked_at,services(name)")
      .eq("user_id", user.id).in("status", ["pending","processing","in_progress"]).order("created_at", { ascending: false }).limit(8),
    supabase.from("favorites").select("services!inner(id,name,price)").eq("user_id", user.id).eq("services.is_active", true).order("created_at", {ascending:false}).limit(3),
    supabase.from("payment_requests").select("id").eq("user_id", user.id).eq("status", "pending").not("correction_reason", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  // Surface failures server-side without breaking the whole page.
  logQueryError("counts", ordersRes.error);
  logQueryError("today", todayOrdersRes.error);
  logQueryError("pending", pendingRes.error);
  logQueryError("processing", processingRes.error);
  logQueryError("completed", completedRes.error);
  logQueryError("cancelled", cancelledRes.error);
  logQueryError("spending", spendingRes.error);
  logQueryError("recentOrders", recentOrdersRes.error);
  logQueryError("weekSpending", weekSpendingRes.error);
  logQueryError("walletActivity", walletActivityRes.error);
  logQueryError("notices", noticesRes.error);

  const totalOrders = ordersRes.count ?? 0;
  const todayOrders = todayOrdersRes.count ?? 0;
  const pendingCount = pendingRes.count ?? 0;
  const processingCount = processingRes.count ?? 0;
  const completedCount = completedRes.count ?? 0;
  const cancelledCount = cancelledRes.count ?? 0;
  const recentOrders = recentOrdersRes.data ?? [];
  const walletActivity = walletActivityRes.data ?? [];
  const notices = noticesRes.data ?? [];

  const totalSpent = (spendingRes.data ?? []).reduce(
    (sum, t) => sum + Math.abs(Number(t.amount)),
    0
  );

  // Build a 7-day spending series from real transaction rows only.
  const dayBuckets = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    dayBuckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const row of weekSpendingRes.data ?? []) {
    const key = new Date(row.created_at).toISOString().slice(0, 10);
    if (dayBuckets.has(key)) {
      dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + Math.abs(Number(row.amount)));
    }
  }
  const chartData: ChartPoint[] = Array.from(dayBuckets.entries()).map(
    ([key, value]) => ({
      label: new Date(`${key}T00:00:00`).toLocaleDateString("en-US", {
        weekday: "short",
      }),
      value,
    })
  );
  const weekTotal = chartData.reduce((s, p) => s + p.value, 0);

  const statusBreakdown = [
    { label: "Completed", value: completedCount, tone: "bg-success" },
    { label: "Processing", value: processingCount, tone: "bg-info" },
    { label: "Pending", value: pendingCount, tone: "bg-warning" },
    { label: "Cancelled", value: cancelledCount, tone: "bg-destructive" },
  ].filter((s) => s.value > 0);

  const latest = recentOrders[0];
  const progress = latest && latest.quantity > 0 && latest.remain != null && latest.remain >= 0 && latest.remain <= latest.quantity
    ? Math.round(100 * (latest.quantity - latest.remain) / latest.quantity) : null;
  const expiring = recentOrders.find(order => {
    const end = refillDeadline(order.provider_response);
    const left = end ? Date.parse(end) - now.getTime() : 0;
    return left > 0 && left <= 86400000 && !refillBlock(order);
  });
  const correction = correctionRes.data;
  logQueryError("depositCorrections", correctionRes.error);

  return (
    <div className={`${styles.overview} mx-auto w-full min-w-0 max-w-5xl space-y-5`}>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl"><CustomerText value="Dashboard" /></h1>
      <section className={`${styles.wallet} rounded-3xl border border-primary/20 p-5 sm:p-8`}>
        <h2 className="flex items-center gap-2 text-sm font-medium"><Wallet size={18} /><CustomerText value="Wallet balance" /></h2>
        <ChangeHighlight key={user.id} value={String(user.balance)}>
          <p className="my-3 break-words text-4xl font-bold tracking-tight tabular-nums sm:text-5xl"><CustomerNumber value={user.balance} currency={user.currency} /></p>
        </ChangeHighlight>
        <Button asChild size="sm" className="rounded-lg"><Link href="/add-funds"><Plus /><CustomerText value="Add Funds" /></Link></Button>
      </section>
      <nav className="grid grid-cols-2 gap-3">
        <Button asChild className="h-12 rounded-xl"><Link href="/services"><Plus /><CustomerText value="New Order" /></Link></Button>
        <Button asChild variant="outline" className="h-12 rounded-xl border-primary text-primary"><Link href="/orders"><ListOrdered /><CustomerText value="My Orders" /></Link></Button>
      </nav>
      {(correction || expiring) && <Link href={correction ? `/add-funds?payment=${correction.id}#deposit-${correction.id}` : `/orders/${expiring!.id}`}
        className="flex items-center gap-3 rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 text-sm font-medium">
        <CircleAlert className="shrink-0 text-amber-600" size={20} /><CustomerText value={correction ? "Review your deposit details" : "Refill period ends within 24 hours"} /><ArrowRight size={16} className="ml-auto shrink-0" />
      </Link>}
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <Card className="min-w-0 rounded-2xl">
          <CardHeader><CardTitle className="text-lg"><CustomerText value="Latest order" /></CardTitle></CardHeader>
          <CardContent>
            {latest ? <Link href={`/orders/${latest.id}`} className="block space-y-3">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><CategoryIcon icon={latest.services?.categories?.icon ?? null} className="size-5" /></span>
                <div className="min-w-0"><p className="break-words font-semibold">{latest.services?.name ?? latest.order_number}</p>
                  <p className="text-sm text-muted-foreground">#{latest.order_number} · <CustomerText value="Quantity" /> <CustomerNumber value={latest.quantity} /></p></div>
              </div>
              <ChangeHighlight value={latest.id + (latest.provider_status || latest.status)}>
                <OrderStatusBadge status={latest.status} providerStatus={latest.provider_status || (latest.provider_order_id ? "Awaiting provider status" : null)} />
              </ChangeHighlight>
              {progress !== null && <div><div className="mb-1 flex justify-between text-sm"><CustomerText value="Delivery progress" /><span><CustomerNumber value={progress} />%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-primary/10"><div className="h-full rounded-full bg-primary" style={{ width: progress + "%" }} /></div><p className="mt-1 text-xs text-muted-foreground"><CustomerNumber value={latest.quantity - latest.remain!} /> / <CustomerNumber value={latest.quantity} /></p></div>}
              <p className="border-t pt-3 text-xs text-muted-foreground"><CustomerText value="Last provider check" /> · {latest.checked_at ? <CustomerDate value={latest.checked_at} /> : <CustomerText value="Not checked yet" />}</p>
            </Link> : <CustomerText value={recentOrdersRes.error ? "Could not load orders." : "No orders yet."} />}
          </CardContent>
        </Card>
        <Card className="min-w-0 rounded-2xl">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0"><CardTitle className="text-lg"><CustomerText value="Recent transactions" /></CardTitle>
            <Link className="text-sm text-primary" href="/transactions"><CustomerText value="View all" /></Link></CardHeader>
          <CardContent>
            {walletActivity.length ? <ChangeHighlight value={walletActivity.map(tx => tx.id).join(",")}><ul className="divide-y">
              {walletActivity.map(tx => {
                const credit = Number(tx.amount) >= 0;
                const Icon = credit ? ArrowDownLeft : ArrowUpRight;
                return <li key={tx.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className={credit ? "rounded-full bg-success/10 p-2 text-success" : "rounded-full bg-destructive/10 p-2 text-destructive"}><Icon size={18} /></span>
                  <div className="min-w-0 flex-1"><TransactionTypeBadge type={tx.type as TransactionType} /><p className="mt-1 text-xs text-muted-foreground"><CustomerDate value={tx.created_at} /></p></div>
                  <strong className={`text-sm tabular-nums ${credit ? "text-success" : "text-destructive"}`}>{credit ? "+" : "−"}<CustomerNumber value={Math.abs(Number(tx.amount))} currency={tx.currency} /></strong>
                </li>;
              })}
            </ul></ChangeHighlight> : <CustomerText value={walletActivityRes.error ? "Could not load transactions." : "No wallet activity yet."} />}
          </CardContent>
        </Card>
      </div>
      <details className="space-y-5">
        <summary className="cursor-pointer rounded-xl border bg-card p-4 text-sm font-semibold"><CustomerText value="More dashboard details" /></summary>
      {!!favoritesRes.data?.length && <section className="glass-card my-4 p-4">
        <h2 className="mb-2 font-semibold"><CustomerText value="Favorite services" /></h2>
        {favoritesRes.data.map(({ services: service }) => service && <div key={service.id} className="flex items-center justify-between gap-3 border-t py-3">
          <div className="min-w-0"><p className="break-words text-sm font-medium">{service.name}</p><p className="text-xs text-muted-foreground">{formatUsd(service.price,4)} <CustomerText value="per 1,000" /></p></div>
          <Button asChild size="sm" variant="outline"><Link href={`/services/${service.id}`}><CustomerText value="Order" /></Link></Button></div>)}
      </section>}
      <section className="glass-card rounded-xl p-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold"><CustomerText value="My active orders" /></h2>
          <Link className="text-sm text-primary" href="/orders"><CustomerText value="View all orders" /></Link></div>
        {activeOrdersRes.error ? <CustomerText value="Could not load active orders." /> : !activeOrdersRes.data?.length ? <CustomerText value="No active orders" /> :
          activeOrdersRes.data.map(order => <Link className="flex flex-wrap items-center justify-between gap-2 border-t py-2 text-sm" href={`/orders/${order.id}`} key={order.id}>
            <span>#{order.order_number} · {order.services?.name}</span>
            <OrderStatusBadge status={order.status} providerStatus={order.provider_status || (order.provider_order_id ? "Awaiting provider status" : null)} />
            <span className="text-xs text-muted-foreground"><CustomerText value="Last provider check" /> · {order.checked_at ? new Date(order.checked_at).toLocaleString("en-GB", {timeZone: "Asia/Dhaka"}) + " (Dhaka)" : <CustomerText value="Not checked yet" />}</span>
          </Link>)}
      </section>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            title="Total Orders"
            value={<AnimatedNumber value={totalOrders} />}
            icon={<ShoppingBag className="h-5 w-5" />}
            color="primary"
            description={`${todayOrders} today`}
          />
          <StatCard
            title="Completed"
            value={<AnimatedNumber value={completedCount} />}
            icon={<CheckCircle2 className="h-5 w-5" />}
            color="success"
          />
          <StatCard
            title="Processing"
            value={<AnimatedNumber value={processingCount} />}
            icon={<Loader2 className="h-5 w-5" />}
            color="info"
          />
          <StatCard
            title="Pending"
            value={<AnimatedNumber value={pendingCount} />}
            icon={<Clock className="h-5 w-5" />}
            color="warning"
          />
          <StatCard
            title="Cancelled"
            value={<AnimatedNumber value={cancelledCount} />}
            icon={<XCircle className="h-5 w-5" />}
            color="destructive"
          />
          <StatCard
            title="Total Spent"
            value={<AnimatedNumber value={totalSpent} format="currency" currency={user.currency} />}
            icon={<TrendingUp className="h-5 w-5" />}
            color="primary"
          />
      </div>

      {/* Chart + order status overview */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base"><CustomerText value="Spending — last 7 days" /></CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                <CustomerText value="Total this week:" />{" "}
                <span className="font-semibold text-foreground">{formatCurrency(weekTotal, user.currency)}</span>
              </p>
            </div>
            <Badge variant="subtle" className="hidden sm:inline-flex">
              {weekTotal > 0 ? "Active" : "No spend"}
            </Badge>
          </CardHeader>
          <CardContent>
            <MiniAreaChart data={chartData} height={180} currency={user.currency} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base"><CustomerText value="Order status" /></CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {totalOrders === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                <CustomerText value="No orders yet." />
              </p>
            ) : (
              statusBreakdown.map((s) => {
                const pct = Math.round((s.value / totalOrders) * 100);
                return (
                  <div key={s.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium"><CustomerText value={s.label} /></span>
                      <span className="tabular-nums text-muted-foreground">
                        {s.value} · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${s.tone} transition-[width] duration-500`}
                        style={{ width: `${Math.max(pct, 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Notices */}
      {notices.length > 0 ? (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="h-4 w-4 text-primary" /> Latest notices
            </CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/notices">
                <CustomerText value="View all" /> <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {notices.map((notice) => (
              <Link
                key={notice.id}
                href="/notices"
                className="block rounded-lg border p-3 transition-colors hover:border-primary/30 hover:bg-accent/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="line-clamp-1 text-sm font-medium">{notice.title}</span>
                  <Badge variant="subtle" className="shrink-0 capitalize">
                    {notice.category}
                  </Badge>
                </div>
                {notice.body ? (
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{notice.body}</p>
                ) : null}
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Recent orders */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold"><CustomerText value="Recent Orders" /></h2>
            <p className="text-xs text-muted-foreground">
              {totalOrders} order{totalOrders === 1 ? "" : "s"} placed in total
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/orders">
              <CustomerText value="View all" /> <ArrowRight />
            </Link>
          </Button>
        </div>

        {recentOrders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="Place your first order and watch your social media grow."
            action={
              <Button asChild className="bg-[#6d28d9] text-white hover:bg-[#5b21b6]">
                <Link href="/services">
                  <Layers /> Browse Services
                </Link>
              </Button>
            }
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground"><CustomerText value="Order" /></th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground"><CustomerText value="Service" /></th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">Qty</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground"><CustomerText value="Amount" /></th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground"><CustomerText value="Date" /></th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id} className="border-b last:border-0 transition-colors hover:bg-muted/50">
                        <td className="px-4 py-3">
                          <Link href={`/orders/${order.id}`} className="font-medium text-primary hover:underline">
                            #{order.order_number}
                          </Link>
                          {order.provider_order_id && (
                            <p className="break-all text-xs text-muted-foreground">Provider Order ID: {order.provider_order_id}</p>
                          )}
                        </td>
                        <td className="max-w-[220px] px-4 py-3">
                          <span className="line-clamp-1">{truncate(order.services?.name ?? "Service", 40)}</span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{order.quantity.toLocaleString()}</td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums">{formatCurrency(order.price, order.currency)}</td>
                        <td className="px-4 py-3">
                          <OrderStatusBadge providerStatus={order.provider_status || (order.provider_order_id ? "Awaiting provider status" : null)} status={order.status as OrderStatus} />
                        </td>
                        <td className="px-4 py-3 text-right text-muted-foreground">{formatDateTime(order.created_at, "MMM d, h:mm a")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <ul className="divide-y md:hidden">
                {recentOrders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/orders/${order.id}`}
                      className="block px-4 py-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-primary">#{order.order_number}</span>
                        <OrderStatusBadge providerStatus={order.provider_status || (order.provider_order_id ? "Awaiting provider status" : null)} status={order.status as OrderStatus} />
                      </div>
                      {order.provider_order_id && (
                        <p className="break-all text-xs text-muted-foreground">Provider Order ID: {order.provider_order_id}</p>
                      )}
                      <p className="mt-1 line-clamp-1 text-sm">{truncate(order.services?.name ?? "Service", 48)}</p>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="tabular-nums">
                          {order.quantity.toLocaleString()} units · {formatCurrency(order.price, order.currency)}
                        </span>
                        <span>{formatDateTime(order.created_at, "MMM d, h:mm a")}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
      </details>
    </div>
  );
}
