import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATALOG } from "@/domain/catalog";
import { TIME_SLOT_LABELS, formatPhone, type TimeSlot } from "@/domain/order-input";
import { CUSTOMER_TIMELINE, STATUS_CUSTOMER_TEXT, STATUS_LABELS } from "@/domain/order-status";
import { formatCZK, formatDateTime, formatDayShort } from "@/lib/format";
import { cn } from "@/lib/cn";
import { getSettings } from "@/server/repositories/settings";
import { getOrderByToken } from "@/server/services/orders";
import { ShareLink } from "@/features/order/ShareLink";
import { CelebrateOnArrival } from "@/features/order/CelebrateOnArrival";

export const metadata: Metadata = { title: "Moje objednávka", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function CustomerOrderPage(props: PageProps<"/objednavka/[token]">) {
  const { token } = await props.params;
  const sp = await props.searchParams;
  const found = await getOrderByToken(token);
  if (!found) notFound();
  const { order, photoIds } = found;
  const { company, game } = await getSettings();
  const q = order.estimate;
  const justSent = sp.odeslano === "1";
  const firstName = order.customerName.split(" ")[0];
  const reached = order.status === "cancelled" ? -1 : order.status === "contacted" ? 0 : CUSTOMER_TIMELINE.indexOf(order.status);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pb-16 pt-6 lg:pt-8">
      {justSent && <CelebrateOnArrival />}
      <div>
        <p className="text-[13px] font-semibold text-muted">Objednávka {order.number}</p>
        <h1 className="mt-1 text-[28px] lg:text-[32px]">{justSent ? `Děkujeme, ${firstName}!` : `Dobrý den, ${firstName}`}</h1>
        <p className="mt-2 text-[17px] text-muted">{justSent ? company.responsePromise : STATUS_CUSTOMER_TEXT[order.status]}</p>
      </div>

      <section className="card p-4" aria-label="Stav objednávky">
        {order.status === "cancelled" ? (
          <p className="font-semibold text-danger">{STATUS_LABELS.cancelled}. {STATUS_CUSTOMER_TEXT.cancelled}</p>
        ) : (
          <ol className="flex flex-col gap-4">
            {[
              { label: "Poptávka přijata", sub: formatDateTime(order.createdAt) },
              { label: "Cena a termín potvrzeny", sub: order.status === "contacted" ? "Už jsme spolu mluvili, potvrzení se připravuje" : order.scheduledAt && reached >= 1 ? formatDateTime(order.scheduledAt) : "Zavoláme vám" },
              { label: "Hotovo", sub: order.status === "done" ? "Děkujeme!" : "" },
            ].map((s, i) => (
              <li key={s.label} className="flex items-start gap-4">
                <span className={cn("mt-1 size-4 shrink-0 rounded-full border-2", i <= reached ? "border-success bg-success" : "border-border bg-surface")} aria-hidden />
                <span className="flex flex-col">
                  <span className={cn("text-[15px] font-semibold", i > reached && "text-muted")}>{s.label}</span>
                  {s.sub && <span className="text-[13px] text-muted">{s.sub}</span>}
                </span>
                <span className="sr-only">{i <= reached ? "splněno" : "čeká"}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {(order.finalPrice !== null || order.agreementNote) && (
        <section className="card flex flex-col gap-2 border-success/40 p-4" aria-label="Domluveno">
          <h2 className="text-[20px]">Domluveno</h2>
          {order.finalPrice !== null && (
            <p className="flex justify-between text-[17px]">
              <span>Konečná cena</span>
              <span className="tabular font-semibold">{formatCZK(order.finalPrice)}</span>
            </p>
          )}
          {order.scheduledAt && (
            <p className="flex justify-between text-[17px]">
              <span>Termín</span>
              <span className="font-semibold">{formatDateTime(order.scheduledAt)}</span>
            </p>
          )}
          {order.agreementNote && <p className="text-[15px] text-muted">{order.agreementNote}</p>}
        </section>
      )}

      <section className="card p-4" aria-label="Položky">
        <h2 className="text-[20px]">Co vyčistíme</h2>
        <ul className="mt-2 flex flex-col">
          {q.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-4 border-b-[0.5px] border-border py-2 last:border-0">
              <span className="min-w-0">
                <span className="text-[15px] font-semibold">{CATALOG[l.kind].label}{l.quantity > 1 ? `, ${l.quantity} ks` : ""}</span>
                <span className="block text-[13px] text-muted">{[...l.details, l.note].filter(Boolean).join(", ")}</span>
              </span>
              <span className="tabular shrink-0 text-[15px] font-semibold">{l.total === null ? "upřesníme" : formatCZK(l.total)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-col gap-1 border-t-[0.5px] border-border pt-2 text-[14px]">
          {q.minimumOrderSurcharge > 0 && <p className="flex justify-between text-muted"><span>Doplatek do minimální objednávky</span><span className="tabular">{formatCZK(q.minimumOrderSurcharge)}</span></p>}
          {q.travelFee > 0 && <p className="flex justify-between text-muted"><span>Doprava</span><span className="tabular">{formatCZK(q.travelFee)}</span></p>}
          {q.discount > 0 && <p className="flex justify-between text-muted"><span>Sleva z bonusu</span><span className="tabular">−{formatCZK(q.discount)}</span></p>}
          <p className="flex justify-between text-[17px] font-semibold"><span>Předběžná cena</span><span className="tabular">{q.hasPhotoEstimate ? "od " : ""}{formatCZK(q.total)}</span></p>
        </div>
      </section>

      <section className="card grid gap-4 p-4 text-[15px] sm:grid-cols-2" aria-label="Údaje">
        <div>
          <h2 className="text-[13px] font-semibold text-muted">Adresa</h2>
          <p>{order.address.street}<br />{order.address.zip} {order.address.city}</p>
        </div>
        <div>
          <h2 className="text-[13px] font-semibold text-muted">Vaše přání</h2>
          <p>{order.preferredDays.map(formatDayShort).join(", ")}<br />{TIME_SLOT_LABELS[order.preferredTime as TimeSlot]}</p>
        </div>
        <div>
          <h2 className="text-[13px] font-semibold text-muted">Telefon</h2>
          <p>{formatPhone(order.customerPhone)}</p>
        </div>
        {order.comment && (
          <div>
            <h2 className="text-[13px] font-semibold text-muted">Poznámka</h2>
            <p className="whitespace-pre-line">{order.comment}</p>
          </div>
        )}
        {photoIds.length > 0 && (
          <div className="sm:col-span-2">
            <h2 className="text-[13px] font-semibold text-muted">Fotky</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {photoIds.map((id) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={id} src={`/api/photos/${id}?t=${encodeURIComponent(token)}`} alt="Fotka k objednávce" className="size-20 rounded-[12px] object-cover" loading="lazy" />
              ))}
            </div>
          </div>
        )}
      </section>

      {game.enabled && order.status !== "cancelled" && (
        <section className="flex items-center gap-4 rounded-[20px] bg-accent-soft p-4" aria-label="Hra">
          <div className="flex-1">
            <h2 className="text-[17px] font-semibold">Zkuste si to sami</h2>
            <p className="text-[14px] text-muted">
              Přejeďte prstem po skvrnách a vyčistěte pohovku.{game.bonusEnabled && game.bonusAmount > 0 ? ` Za vyčištění dostanete slevu ${formatCZK(game.bonusAmount)} na příští objednávku.` : ""}
            </p>
          </div>
          <Link href={`/objednavka/${token}/hra`} className="tap tap-hover inline-flex min-h-11 items-center rounded-[12px] bg-accent px-6 text-[15px] font-semibold text-on-accent">
            Hrát
          </Link>
        </section>
      )}

      <ShareLink />
      <p className="px-2 text-[13px] text-muted">
        Potřebujete něco změnit? Zavolejte nám{company.phone ? ` na ${company.phone}` : ""}.
      </p>
    </div>
  );
}
