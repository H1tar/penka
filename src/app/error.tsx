"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-start justify-center gap-4 px-4">
      <h1 className="text-[28px]">Něco se pokazilo</h1>
      <p className="text-muted">Stránku se nepodařilo načíst. Rozpracovaná objednávka zůstala uložená.</p>
      <button onClick={reset} className="tap inline-flex min-h-11 items-center rounded-[12px] bg-primary px-6 font-semibold text-on-primary">Zkusit znovu</button>
    </div>
  );
}
