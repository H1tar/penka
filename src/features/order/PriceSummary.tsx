import type { Quote } from "@/domain/pricing";
import { formatCZK } from "@/lib/format";
import { cn } from "@/lib/cn";

export function PriceSummary({ quote, minimumOrder, vatPayer, className }: { quote: Quote; minimumOrder: number; vatPayer: boolean; className?: string }) {
  const rows: [string, string][] = [];
  if (quote.minimumOrderSurcharge > 0) rows.push([`Doplatek do minimální objednávky ${formatCZK(minimumOrder)}`, formatCZK(quote.minimumOrderSurcharge)]);
  if (quote.travelFee > 0) rows.push(["Doprava", formatCZK(quote.travelFee)]);
  if (quote.discount > 0) rows.push(["Sleva z bonusu", `−${formatCZK(quote.discount)}`]);
  return (
    <div className={cn("flex flex-col gap-2 border-t-[0.5px] border-border pt-4 text-[14px]", className)}>
      {rows.map(([l, v]) => (
        <div key={l} className="flex justify-between gap-4 text-muted">
          <span>{l}</span>
          <span className="tabular">{v}</span>
        </div>
      ))}
      <div className="flex justify-between gap-4 text-[17px] font-semibold">
        <span>{quote.hasPhotoEstimate ? "Předběžně, bez položek podle fotky" : "Předběžně celkem"}</span>
        <span className="tabular">{formatCZK(quote.total)}</span>
      </div>
      <p className="text-[13px] text-muted">
        {vatPayer ? "Ceny jsou včetně DPH." : "Nejsme plátci DPH."} Konečnou cenu potvrdíme po prohlédnutí fotek nebo po telefonu.
      </p>
    </div>
  );
}
