const TZ = "Europe/Prague";

const czk = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0, minimumFractionDigits: 0 });
const num = new Intl.NumberFormat("cs-CZ");

export function formatCZK(value: number): string {
  return czk.format(value);
}
export function formatNumber(value: number): string {
  return num.format(value);
}

export function formatDateTime(d: Date | string): string {
  return new Intl.DateTimeFormat("cs-CZ", { timeZone: TZ, day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(d));
}
export function formatDate(d: Date | string): string {
  return new Intl.DateTimeFormat("cs-CZ", { timeZone: TZ, day: "numeric", month: "numeric", year: "numeric" }).format(new Date(d));
}
/** „út 15. 12.“ z ISO data YYYY-MM-DD */
export function formatDayShort(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  const wd = new Intl.DateTimeFormat("cs-CZ", { timeZone: TZ, weekday: "short" }).format(d);
  const dm = new Intl.DateTimeFormat("cs-CZ", { timeZone: TZ, day: "numeric", month: "numeric" }).format(d);
  return `${wd} ${dm}`;
}
export function formatDayLong(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return new Intl.DateTimeFormat("cs-CZ", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(d);
}

/** Dnešní datum v Praze jako YYYY-MM-DD */
export function todayIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return parts;
}
export function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Česká množná čísla: plural(3, ["položka","položky","položek"]) */
export function plural(n: number, forms: [string, string, string]): string {
  if (n === 1) return forms[0];
  if (n >= 2 && n <= 4) return forms[1];
  return forms[2];
}
