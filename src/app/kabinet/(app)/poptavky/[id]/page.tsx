import Link from "next/link";
import { notFound } from "next/navigation";
import { CATALOG } from "@/domain/catalog";
import { TIME_SLOT_LABELS, formatPhone, type TimeSlot } from "@/domain/order-input";
import { STATUS_LABELS, type OrderStatus } from "@/domain/order-status";
import { formatCZK, formatDateTime, formatDayShort } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { getOrderById, orderLink } from "@/server/services/orders";
import { StatusBadge } from "@/ui/Badge";
import { OrderEditor } from "@/features/cabinet/OrderEditor";
import { PhotoGallery } from "@/features/cabinet/PhotoGallery";

function pragueParts(d: Date | null) {
  if (!d) return { date: "", time: "" };
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const g = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}

function eventText(type: string, data: Record<string, unknown>): string {
  if (type === "created") return "Poptávka odeslána zákazníkem";
  const parts: string[] = [];
  const st = data.status as { from: OrderStatus; to: OrderStatus } | undefined;
  if (st) parts.push(`stav ${STATUS_LABELS[st.from].toLowerCase()} → ${STATUS_LABELS[st.to].toLowerCase()}`);
  if ("finalPrice" in data) parts.push(data.finalPrice === null ? "cena smazána" : `cena ${formatCZK(Number(data.finalPrice))}`);
  if ("scheduledAt" in data) parts.push(data.scheduledAt ? `termín ${formatDateTime(String(data.scheduledAt))}` : "termín smazán");
  return parts.length ? `Změna: ${parts.join(", ")}` : "Úprava poznámek";
}

export default async function OrderDetailPage(props: PageProps<"/kabinet/poptavky/[id]">) {
  await requireUser();
  const { id } = await props.params;
  const found = await getOrderById(id);
  if (!found) notFound();
  const { order: o, photos, events } = found;
  const q = o.estimate;
  const sched = pragueParts(o.scheduledAt);
  const tel = o.customerPhone;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex items-center gap-2">
        <Link href="/kabinet/poptavky" className="tap flex size-11 items-center justify-center rounded-full bg-surface" aria-label="Zpět na poptávky">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m15 18-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-[24px] lg:text-[28px]">{o.customerName}</h1>
          <p className="flex items-center gap-2 text-[14px] text-muted">
            {o.number} <StatusBadge status={o.status} />
          </p>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-6">
          <section className="card flex flex-col gap-4 p-4">
            <div className="flex flex-wrap gap-2">
              <a href={`tel:${tel}`} className="tap tap-hover inline-flex min-h-11 items-center rounded-[12px] bg-primary px-6 text-[15px] font-semibold text-on-primary">
                Zavolat {formatPhone(tel)}
              </a>
              {o.customerEmail && (
                <a href={`mailto:${o.customerEmail}`} className="tap inline-flex min-h-11 items-center rounded-[12px] border-[0.5px] border-border bg-surface px-6 text-[15px] font-semibold">
                  Napsat e-mail
                </a>
              )}
              <a href={`https://mapy.cz/?q=${encodeURIComponent(`${o.address.street}, ${o.address.zip} ${o.address.city}`)}`} target="_blank" rel="noreferrer" className="tap inline-flex min-h-11 items-center rounded-[12px] border-[0.5px] border-border bg-surface px-6 text-[15px] font-semibold">
                Otevřít v Mapy.cz
              </a>
            </div>
            <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
              <div>
                <dt className="text-[13px] font-semibold text-muted">Adresa</dt>
                <dd>{o.address.street}, {o.address.zip} {o.address.city}</dd>
              </div>
              <div>
                <dt className="text-[13px] font-semibold text-muted">Přání zákazníka</dt>
                <dd>{o.preferredDays.map(formatDayShort).join(", ")}; {TIME_SLOT_LABELS[o.preferredTime as TimeSlot].toLowerCase()}</dd>
              </div>
              {o.comment && (
                <div className="sm:col-span-2">
                  <dt className="text-[13px] font-semibold text-muted">Poznámka zákazníka</dt>
                  <dd className="whitespace-pre-line">{o.comment}</dd>
                </div>
              )}
              {o.storageInterest && (
                <div className="sm:col-span-2">
                  <dd className="rounded-[12px] bg-accent-soft px-4 py-2 text-[14px] font-semibold">Zákazník má zájem i o uskladnění nábytku.</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="card p-4">
            <h2 className="text-[20px]">Položky</h2>
            <ul className="mt-2">
              {q.lines.map((l, i) => (
                <li key={i} className="flex justify-between gap-4 border-b-[0.5px] border-border py-2 last:border-0">
                  <span className="min-w-0">
                    <span className="text-[15px] font-semibold">{CATALOG[l.kind].label}{l.quantity > 1 ? `, ${l.quantity} ks` : ""}</span>
                    <span className="block text-[13px] text-muted">{[...l.details, l.note].filter(Boolean).join(", ")}</span>
                  </span>
                  <span className="tabular shrink-0 text-[15px] font-semibold">{l.total === null ? <span className="text-warning">podle fotky</span> : formatCZK(l.total)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-col gap-1 border-t-[0.5px] border-border pt-2 text-[14px] text-muted">
              {q.minimumOrderSurcharge > 0 && <p className="flex justify-between"><span>Doplatek do minima</span><span className="tabular">{formatCZK(q.minimumOrderSurcharge)}</span></p>}
              {q.travelFee > 0 && <p className="flex justify-between"><span>Doprava</span><span className="tabular">{formatCZK(q.travelFee)}</span></p>}
              {q.discount > 0 && <p className="flex justify-between"><span>Bonus {o.bonusCode}</span><span className="tabular">−{formatCZK(q.discount)}</span></p>}
              <p className="flex justify-between text-[17px] font-semibold text-text"><span>Předběžný odhad</span><span className="tabular">{q.hasPhotoEstimate ? "od " : ""}{formatCZK(q.total)}</span></p>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="text-[20px]">Fotky ({photos.length})</h2>
            {photos.length ? <PhotoGallery ids={photos.map((p) => p.id)} /> : <p className="mt-2 text-[15px] text-muted">Zákazník fotky nepřiložil.</p>}
          </section>

          <section className="card p-4">
            <h2 className="text-[20px]">Historie</h2>
            <ol className="mt-2 flex flex-col gap-2 text-[14px]">
              {events.map((e) => (
                <li key={e.id} className="flex gap-4">
                  <span className="tabular shrink-0 text-muted">{formatDateTime(e.createdAt)}</span>
                  <span>{eventText(e.type, e.data)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
          <OrderEditor
            order={{ id: o.id, status: o.status, finalPrice: o.finalPrice, scheduledDate: sched.date, scheduledTime: sched.time, agreementNote: o.agreementNote ?? "", internalNote: o.internalNote ?? "", hasEmail: Boolean(o.customerEmail), suggestedPrice: q.total }}
          />
          <a href={orderLink(o.publicToken)} target="_blank" rel="noreferrer" className="px-2 text-[14px] font-semibold text-accent">
            Zobrazit stránku zákazníka
          </a>
        </aside>
      </div>
    </div>
  );
}
