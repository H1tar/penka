import Link from "next/link";

export const metadata = { title: "Jste offline" };

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-[28px]">Jste offline</h1>
      <p className="text-muted">Rozpracovaná objednávka je uložená ve vašem telefonu. Jakmile se připojíte, můžete pokračovat.</p>
      <Link href="/" className="tap inline-flex min-h-11 items-center rounded-[12px] bg-primary px-6 font-semibold text-on-primary">Zkusit znovu</Link>
    </div>
  );
}
