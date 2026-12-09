import { formatCZK, formatDate } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { getSettings } from "@/server/repositories/settings";
import { bonusOverview } from "@/server/services/reports";
import { GameEditor } from "@/features/cabinet/GameEditor";

export default async function GamePage() {
  await requireUser("owner");
  const [{ game }, b] = await Promise.all([getSettings(), bonusOverview()]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-[28px] lg:text-[32px]">Hra a bonusy</h1>
        <p className="text-[15px] text-muted">Po odeslání poptávky může zákazník vyčistit skvrny na pohovce. Vy rozhodujete, jestli hru nabízet a jestli za ni dávat slevu na příští objednávku.</p>
      </div>
      <GameEditor game={game} />
      <section className="card p-4">
        <h2 className="text-[20px]">Vydané bonusy</h2>
        <p className="mt-1 text-[15px] text-muted">
          Vydáno {b.issued?.n ?? 0} ({formatCZK(Number(b.issued?.total ?? 0))}), uplatněno {b.redeemed?.n ?? 0} ({formatCZK(Number(b.redeemed?.total ?? 0))}).
        </p>
        {b.list.length > 0 && (
          <ul className="mt-2 divide-y-[0.5px] divide-border text-[14px]">
            {b.list.map((x) => (
              <li key={x.id} className="flex justify-between gap-4 py-2">
                <span className="tabular font-semibold">{x.code}</span>
                <span className="text-muted">{x.redeemedAt ? `uplatněn ${formatDate(x.redeemedAt)}` : x.expiresAt < new Date() ? "propadl" : `platí do ${formatDate(x.expiresAt)}`}</span>
                <span className="tabular">{formatCZK(x.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
