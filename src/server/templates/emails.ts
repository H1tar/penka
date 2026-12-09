import "server-only";
import type { Company } from "@/domain/company";
import { STATUS_LABELS, type OrderStatus } from "@/domain/order-status";
import type { Quote } from "@/domain/pricing";
import { formatCZK, formatDateTime } from "@/lib/format";

function quoteText(q: Quote): string {
  const lines = q.lines.map((l) => {
    const price = l.total === null ? "ocenění podle fotky" : formatCZK(l.total);
    return `• ${l.title}${l.quantity > 1 ? ` (${l.quantity} ks)` : ""}, ${l.details.join(", ")}: ${price}`;
  });
  const total = q.hasPhotoEstimate ? `od ${formatCZK(q.total)}` : formatCZK(q.total);
  return `${lines.join("\n")}\n\nPředběžná cena: ${total}`;
}

export function customerOrderReceived(p: { company: Company; number: string; name: string; link: string; quote: Quote }) {
  return {
    subject: `Poptávka ${p.number} je u nás`,
    text: `Dobrý den, ${p.name.split(" ")[0]},

děkujeme za poptávku. ${p.company.responsePromise}

${quoteText(p.quote)}

Konečnou cenu a termín potvrdíme po telefonu. Stav objednávky najdete tady:
${p.link}

S pozdravem
${p.company.brandName}${p.company.phone ? `\n${p.company.phone}` : ""}`,
  };
}

export function ownerNewOrder(p: { number: string; name: string; phone: string; address: string; link: string; quote: Quote; photos: number }) {
  return {
    subject: `Nová poptávka ${p.number}: ${p.name}`,
    text: `Nová poptávka ${p.number}

Zákazník: ${p.name}
Telefon: ${p.phone}
Adresa: ${p.address}
Fotky: ${p.photos}

${quoteText(p.quote)}

Otevřít v kabinetu: ${p.link}`,
  };
}

export function customerStatusChanged(p: { company: Company; number: string; status: OrderStatus; finalPrice: number | null; scheduledAt: Date | null; link: string }) {
  const details = [
    p.finalPrice !== null ? `Cena: ${formatCZK(p.finalPrice)}` : null,
    p.scheduledAt ? `Termín: ${formatDateTime(p.scheduledAt)}` : null,
  ].filter(Boolean);
  return {
    subject: `Objednávka ${p.number}: ${STATUS_LABELS[p.status].toLowerCase()}`,
    text: `Dobrý den,

u vaší objednávky ${p.number} je nový stav: ${STATUS_LABELS[p.status]}.
${details.length ? `\n${details.join("\n")}\n` : ""}
Podrobnosti: ${p.link}

S pozdravem
${p.company.brandName}`,
  };
}
