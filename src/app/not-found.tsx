import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-4">
      <h1 className="text-[28px]">Tahle stránka neexistuje</h1>
      <p className="text-muted">Odkaz je možná neúplný. Pokud hledáte svou objednávku, otevřete odkaz z potvrzovacího e-mailu znovu.</p>
      <Link href="/" className="tap inline-flex min-h-11 items-center rounded-[12px] bg-primary px-6 font-semibold text-on-primary">Na úvod</Link>
    </div>
  );
}
