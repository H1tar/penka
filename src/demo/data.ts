/**
 * UKÁZKOVÁ DATA (DEMO). Nic z tohoto souboru nepoužívá produkční logika.
 * Jména, telefony i adresy jsou smyšlené. Telefonní čísla jsou z rozsahu, který se v ČR nepřiděluje zákazníkům (+420 7xx 000 xxx).
 */
import type { Company } from "@/domain/company";
import type { OrderItemInput } from "@/domain/order-input";
import type { OrderStatus } from "@/domain/order-status";

export const DEMO_COMPANY: Company = {
  brandName: "Pěnka",
  tagline: "Čištění a uskladnění nábytku u vás doma",
  legalName: "Pěnka ukázková s.r.o.",
  ico: "12345678",
  dic: "",
  address: "Korunní 1, 120 00 Praha 2",
  phone: "+420 700 000 100",
  email: "ahoj@penka-demo.cz",
  serviceArea: "Praha a okolí do 30 km",
  openingHours: "Po–Pá 8–18, So 9–13",
  accentColor: "#2F7FC1",
  responsePromise: "Ozveme se vám do 2 hodin v pracovní době.",
};

export const DEMO_USERS = [
  { email: "majitel@penka-demo.cz", name: "Karel Majitel", role: "owner" as const, password: "UkazkoveHeslo1" },
  { email: "dispecer@penka-demo.cz", name: "Eva Dispečerka", role: "manager" as const, password: "UkazkoveHeslo2" },
];

export interface DemoOrder {
  name: string;
  phone: string;
  email?: string;
  street: string;
  city: string;
  zip: string;
  items: OrderItemInput[];
  status: OrderStatus;
  daysAgo: number;
  hoursAgo?: number;
  preferredTime: "morning" | "afternoon" | "evening" | "any";
  comment?: string;
  photos: number;
  finalPrice?: number;
  scheduledInDays?: number;
  agreementNote?: string;
  storageInterest?: boolean;
}

export const DEMO_ORDERS: DemoOrder[] = [
  {
    name: "Jana Nováková", phone: "+420700000201", email: "jana.novakova@example.cz", street: "Korunní 12", city: "Praha 2", zip: "120 00",
    items: [
      { kind: "sofa", params: { seats: "3", material: "fabric" }, extras: ["pets"], quantity: 1 },
      { kind: "armchair", params: { type: "classic", material: "fabric" }, extras: [], quantity: 2 },
      { kind: "other", params: {}, extras: [], quantity: 1, note: "Starý puf v předsíni" },
    ],
    status: "new", daysAgo: 0, hoursAgo: 1, preferredTime: "afternoon", comment: "Zvonek nefunguje, prosím zavolejte.", photos: 3,
  },
  {
    name: "Petr Dvořák", phone: "+420700000202", street: "Lidická 40", city: "Brno", zip: "602 00",
    items: [{ kind: "mattress", params: { size: "160", sides: "both" }, extras: ["mites"], quantity: 1 }],
    status: "contacted", daysAgo: 1, preferredTime: "morning", photos: 1,
  },
  {
    name: "Lucie Černá", phone: "+420700000203", email: "lucie.cerna@example.cz", street: "Dejvická 8", city: "Praha 6", zip: "160 00",
    items: [{ kind: "chair", params: { type: "seatBack" }, extras: [], quantity: 6 }],
    status: "confirmed", daysAgo: 2, preferredTime: "evening", photos: 0, finalPrice: 1440, scheduledInDays: 3,
    agreementNote: "Přijedeme ve čtvrtek v 17:00. Židle prosím odsuňte od stolu.",
  },
  {
    name: "Martin Svoboda", phone: "+420700000204", street: "Náměstí Starosty Pavla 5", city: "Kladno", zip: "272 01",
    items: [
      { kind: "sofa", params: { seats: "corner", material: "microfiber" }, extras: ["stains", "odor"], quantity: 1 },
      { kind: "other", params: {}, extras: [], quantity: 1, note: "Dětská autosedačka" },
    ],
    status: "new", daysAgo: 0, hoursAgo: 5, preferredTime: "any", photos: 2, storageInterest: true,
    comment: "Na jaře se stěhujeme, zajímá mě i uskladnění sedačky na 2 měsíce.",
  },
  {
    name: "Tereza Malá", phone: "+420700000205", street: "Táborská 22", city: "Praha 4", zip: "140 00",
    items: [{ kind: "armchair", params: { type: "wing", material: "velvet" }, extras: ["protection"], quantity: 1 }],
    status: "done", daysAgo: 9, preferredTime: "morning", photos: 1, finalPrice: 1100, scheduledInDays: -5,
    agreementNote: "Hotovo, křeslo schne zhruba 6 hodin.",
  },
  {
    name: "Ondřej Procházka", phone: "+420700000206", email: "ondra.p@example.cz", street: "Husova 3", city: "Plzeň", zip: "301 00",
    items: [
      { kind: "sofa", params: { seats: "2", material: "leather" }, extras: [], quantity: 1 },
      { kind: "chair", params: { type: "office" }, extras: ["stains"], quantity: 2 },
    ],
    status: "confirmed", daysAgo: 3, preferredTime: "afternoon", photos: 0, finalPrice: 1990, scheduledInDays: 1,
    agreementNote: "Pátek 14:00, parkování ve dvoře.",
  },
  {
    name: "Veronika Kučerová", phone: "+420700000207", street: "Masarykova 77", city: "Říčany", zip: "251 01",
    items: [{ kind: "mattress", params: { size: "90", sides: "one" }, extras: [], quantity: 2 }],
    status: "cancelled", daysAgo: 6, preferredTime: "morning", photos: 0, comment: "Zrušeno – zákaznice odjela do zahraničí.",
  },
  {
    name: "Jiří Veselý", phone: "+420700000208", street: "Žižkova 15", city: "Mladá Boleslav", zip: "293 01",
    items: [{ kind: "sofa", params: { seats: "4", material: "fabric" }, extras: ["pets", "odor"], quantity: 1 }],
    status: "contacted", daysAgo: 1, hoursAgo: 3, preferredTime: "evening", photos: 2,
  },
];
