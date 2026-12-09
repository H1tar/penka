export const ORDER_STATUSES = ["new", "contacted", "confirmed", "done", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Nová",
  contacted: "Čeká na potvrzení",
  confirmed: "Potvrzeno",
  done: "Hotovo",
  cancelled: "Zrušeno",
};

/** Text pro zákazníka na jeho stránce objednávky */
export const STATUS_CUSTOMER_TEXT: Record<OrderStatus, string> = {
  new: "Poptávku máme. Brzy vám zavoláme a domluvíme cenu i termín.",
  contacted: "Už jsme spolu mluvili. Jakmile potvrdíme cenu a termín, uvidíte je tady.",
  confirmed: "Cena i termín jsou domluvené. Těšíme se na vás.",
  done: "Hotovo. Děkujeme, že jste nám svěřili svůj nábytek.",
  cancelled: "Objednávka byla zrušena. Pokud jde o omyl, zavolejte nám.",
};

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ["contacted", "confirmed", "cancelled"],
  contacted: ["confirmed", "cancelled", "new"],
  confirmed: ["done", "cancelled", "contacted"],
  done: ["confirmed"],
  cancelled: ["new"],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return from === to || TRANSITIONS[from].includes(to);
}

export const CUSTOMER_TIMELINE: OrderStatus[] = ["new", "confirmed", "done"];
