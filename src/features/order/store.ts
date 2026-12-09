"use client";
import { useSyncExternalStore } from "react";
import type { OrderItemInput, TimeSlot } from "@/domain/order-input";

/**
 * Rozpracovaná objednávka v prohlížeči (přežije obnovení stránky).
 * Cena se tu NEUKLÁDÁ – vždy ji počítá server.
 */
export interface CartItem extends OrderItemInput {
  id: string;
}
export interface ContactDraft {
  name: string;
  phone: string;
  email: string;
  street: string;
  city: string;
  zip: string;
  preferredDays: string[];
  preferredTime: TimeSlot;
  comment: string;
  storageInterest: boolean;
  bonusCode: string;
}
export interface DraftState {
  items: CartItem[];
  contact: ContactDraft;
  /** Klíč odeslání – zůstává stejný při opakovaném pokusu, mění se až po úspěchu. */
  idempotencyKey: string;
}

const KEY = "penka:rozpracovano";
const EMPTY_CONTACT: ContactDraft = { name: "", phone: "", email: "", street: "", city: "", zip: "", preferredDays: [], preferredTime: "any", comment: "", storageInterest: false, bonusCode: "" };

function uuid() {
  return crypto.randomUUID();
}
function fresh(): DraftState {
  return { items: [], contact: EMPTY_CONTACT, idempotencyKey: uuid() };
}

let state: DraftState | null = null;
const listeners = new Set<() => void>();

function read(): DraftState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<DraftState>) : null;
    state = parsed?.idempotencyKey ? { ...fresh(), ...parsed, contact: { ...EMPTY_CONTACT, ...parsed.contact } } : fresh();
  } catch {
    state = fresh();
  }
  return state;
}
function write(next: DraftState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* plné úložiště – nevadí, data zůstanou v paměti */
  }
  listeners.forEach((l) => l());
}

const SERVER: DraftState = { items: [], contact: EMPTY_CONTACT, idempotencyKey: "" };

export function useDraft(): DraftState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          state = null;
          cb();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    read,
    () => SERVER,
  );
}

export const draft = {
  addItem(item: OrderItemInput) {
    const s = read();
    write({ ...s, items: [...s.items, { ...item, id: uuid() }] });
  },
  updateItem(id: string, patch: Partial<OrderItemInput>) {
    const s = read();
    write({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  },
  removeItem(id: string) {
    const s = read();
    write({ ...s, items: s.items.filter((i) => i.id !== id) });
  },
  setContact(patch: Partial<ContactDraft>) {
    const s = read();
    write({ ...s, contact: { ...s.contact, ...patch } });
  },
  /** Po úspěšném odeslání: vyprázdnit košík, ponechat kontakt pro příště (bez poznámky a bonusu). */
  completed() {
    const s = read();
    write({ items: [], contact: { ...s.contact, comment: "", bonusCode: "", preferredDays: [] }, idempotencyKey: uuid() });
  },
};
