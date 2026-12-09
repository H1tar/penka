import Link from "next/link";
import { CATALOG } from "@/domain/catalog";
import { formatPhone } from "@/domain/order-input";
import type { OrderStatus } from "@/domain/order-status";
import { formatCZK, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { listOrders } from "@/server/services/orders";
import { StatusBadge } from "@/ui/Badge";
import { controlClass } from "@/ui/Field";

const FILTERS: { key: string; label: string; statuses?: OrderStatus[] }[] = [
  { key: "aktivni", label: "Rozpracované", statuses: ["new", "contacted", "confirmed"] },
  { key: "nove", label: "Nové", statuses: ["new"] },
  { key: "potvrzene", label: "Potvrzené", statuses: ["confirmed"] },
  { key: "hotove", label: "Hotové", statuses: ["done"] },
  { key: "vse", label: "Vše" },
];

export default async function OrdersPage(props: PageProps<"/kabinet/poptavky">) {
  await requireUser();
  const sp = await props.searchParams;
  const filterKey = typeof sp.filtr === "string" ? sp.filtr : "aktivni";
  const q = typeof sp.q === "string" ? sp.q : "";
  const filter = FILTERS.find((f) => f.key === filterKey) ?? FILTERS[0]!;
  const [orders, all] = await Promise.all([listOrders({ statuses: filter.statuses, q }), listOrders({ statuses: ["new"] })]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] lg:text-[32px]">Poptávky</h1>
          <p className="text-[15px] text-muted">{all.length ? `${all.length} ${all.length === 1 ? "nová čeká" : all.length < 5 ? "nové čekají" : "nových čeká"} na zavolání` : "Žádná nová poptávka nečeká."}</p>
        </div>
        <form className="w-full sm:w-72" role="search">
          <input type="hidden" name="filtr" value={filter.key} />
          <label className="sr-only" htmlFor="q">Hledat</label>
          <input id="q" name="q" defaultValue={q} placeholder="Jméno, telefon nebo číslo" className={cn(controlClass, "min-h-11 bg-[rgba(0,0,0,0.05)] dark:bg-[rgba(255,255,255,0.1)] border-transparent")} />
        </form>
      </div>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]" aria-label="Filtr">
        {FILTERS.map((f) => (
          <Link key={f.key} href={{ query: { filtr: f.key, ...(q ? { q } : {}) } }} aria-current={f.key === filter.key ? "page" : undefined} className={cn("tap flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-[15px] font-semibold", f.key === filter.key ? "bg-primary text-on-primary" : "border-[0.5px] border-border bg-surface")}>
            {f.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <div className="card p-8 text-center text-muted">{q ? "Nic jsme nenašli. Zkuste jiné jméno nebo číslo." : "Tady zatím nic není. Nové poptávky se objeví hned po odeslání."}</div>
      ) : (
        <ul className="card divide-y-[0.5px] divide-border overflow-hidden">
          {orders.map((o) => {
            const summary = o.items.map((i) => `${CATALOG[i.kind].label.toLowerCase()}${i.quantity > 1 ? ` ${i.quantity}×` : ""}`).join(", ");
            const price = o.finalPrice ?? o.estimate.total;
            return (
              <li key={o.id}>
                <Link href={`/kabinet/poptavky/${o.id}`} className="flex items-center gap-4 px-4 py-4 transition-colors duration-300 hover:bg-surface-2">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold">
                      {o.customerName}
                      <span className="text-[13px] font-normal text-muted">{o.number}</span>
                    </p>
                    <p className="truncate text-[14px] text-muted">
                      {o.address.city}: {summary}
                    </p>
                    <p className="text-[12px] text-muted">
                      {formatDateTime(o.createdAt)}, {formatPhone(o.customerPhone)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="tabular text-[15px] font-semibold">{o.finalPrice === null && o.needsPhotoEstimate ? `od ${formatCZK(price)}` : formatCZK(price)}</span>
                    <StatusBadge status={o.status} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
