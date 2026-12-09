import { env, isDemo } from "@/config/env";
import { STATUS_LABELS } from "@/domain/order-status";
import { formatDateTime } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { systemOverview } from "@/server/services/reports";

export default async function SystemPage() {
  await requireUser("owner");
  const s = await systemOverview();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-[28px] lg:text-[32px]">Systém</h1>
        <p className="text-[15px] text-muted">Přehled instance a odchozích zpráv.</p>
      </div>
      <section className="card grid gap-4 p-4 text-[15px] sm:grid-cols-2">
        <div>
          <p className="text-[13px] font-semibold text-muted">Režim</p>
          <p className="font-semibold">{isDemo ? "Ukázkový (DEMO)" : "Ostrý provoz"}</p>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-muted">E-maily</p>
          <p className="font-semibold">{env.MAIL_TRANSPORT === "smtp" && !isDemo ? "Odesílají se přes SMTP" : "Jen se ukládají (neodesílají se)"}</p>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-muted">Poptávky za 30 dní</p>
          <p className="tabular font-semibold">{s.last30}</p>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-muted">Databáze</p>
          <p>{s.dbVersion}</p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-[13px] font-semibold text-muted">Podle stavu</p>
          <p>{s.byStatus.map((r) => `${STATUS_LABELS[r.status]} ${r.n}`).join(", ") || "Zatím žádné poptávky"}</p>
        </div>
        {s.demoOrders > 0 && (
          <div className="rounded-[12px] bg-warning-soft p-4 text-[14px] text-warning sm:col-span-2">
            V databázi je {s.demoOrders} ukázkových poptávek. Před ostrým startem je smažte příkazem <code className="font-semibold">npm run demo:purge</code> (postup je v souboru docs/provoz.md).
          </div>
        )}
      </section>
      <section className="card p-4">
        <h2 className="text-[20px]">Odchozí e-maily</h2>
        {s.mail.length === 0 ? (
          <p className="mt-2 text-[15px] text-muted">Zatím žádné.</p>
        ) : (
          <ul className="mt-2 divide-y-[0.5px] divide-border text-[14px]">
            {s.mail.map((m) => (
              <li key={m.id} className="flex flex-col gap-1 py-2">
                <span className="flex justify-between gap-4">
                  <span className="font-semibold">{m.subject}</span>
                  <span className="shrink-0 text-muted">{{ queued: "ve frontě", sent: "odesláno", failed: "chyba", skipped: "jen uloženo" }[m.status]}</span>
                </span>
                <span className="text-muted">Komu: {m.to}, {formatDateTime(m.createdAt)}</span>
                <details>
                  <summary className="cursor-pointer text-accent">Zobrazit text</summary>
                  <pre className="mt-2 whitespace-pre-wrap rounded-[12px] bg-surface-2 p-4 font-sans text-[13px]">{m.body}</pre>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
