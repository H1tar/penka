/**
 * Katalog nábytku – STRUKTURA položek (jaké parametry existují).
 * Ceny sem nepatří: ty jsou v tarifech firmy (PricingConfig), které se ukládají do databáze.
 */
export const ITEM_KINDS = ["sofa", "armchair", "mattress", "chair", "other"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export interface ParamOption {
  value: string;
  label: string;
}
export interface ParamDef {
  key: string;
  label: string;
  options: ParamOption[];
  defaultValue: string;
}
export interface ExtraDef {
  key: string;
  label: string;
  hint?: string;
}
export interface ItemKindDef {
  kind: ItemKind;
  label: string;
  labelPlural: string;
  description: string;
  params: ParamDef[];
  extras: ExtraDef[];
  /** Položka se vždy oceňuje podle fotky (např. „Jiné“). */
  alwaysPhotoEstimate?: boolean;
  /** Zákazník musí položku popsat vlastními slovy. */
  requiresNote?: boolean;
}

const material: ParamDef = {
  key: "material",
  label: "Materiál",
  defaultValue: "fabric",
  options: [
    { value: "fabric", label: "Látka" },
    { value: "microfiber", label: "Mikrovlákno" },
    { value: "velvet", label: "Samet" },
    { value: "leather", label: "Kůže" },
  ],
};

const commonExtras: ExtraDef[] = [
  { key: "pets", label: "Zvířecí chlupy", hint: "Důkladné vysátí srsti před čištěním" },
  { key: "stains", label: "Silné skvrny", hint: "Víno, káva, mastnota, inkoust" },
  { key: "odor", label: "Odstranění zápachu", hint: "Ozonové ošetření" },
];

export const CATALOG: Record<ItemKind, ItemKindDef> = {
  sofa: {
    kind: "sofa",
    label: "Pohovka",
    labelPlural: "Pohovky",
    description: "Gauč, sedačka nebo rozkládací pohovka",
    params: [
      {
        key: "seats",
        label: "Velikost",
        defaultValue: "3",
        options: [
          { value: "2", label: "2 místa" },
          { value: "3", label: "3 místa" },
          { value: "4", label: "4 místa" },
          { value: "corner", label: "Rohová" },
        ],
      },
      material,
    ],
    extras: [...commonExtras, { key: "protection", label: "Impregnace", hint: "Ochrana látky proti novým skvrnám" }],
  },
  armchair: {
    kind: "armchair",
    label: "Křeslo",
    labelPlural: "Křesla",
    description: "Klasické, ušák nebo relaxační křeslo",
    params: [
      {
        key: "type",
        label: "Typ",
        defaultValue: "classic",
        options: [
          { value: "classic", label: "Klasické" },
          { value: "wing", label: "Ušák" },
          { value: "recliner", label: "Relaxační" },
        ],
      },
      material,
    ],
    extras: [...commonExtras, { key: "protection", label: "Impregnace", hint: "Ochrana látky proti novým skvrnám" }],
  },
  mattress: {
    kind: "mattress",
    label: "Matrace",
    labelPlural: "Matrace",
    description: "Čištění a ošetření proti roztočům",
    params: [
      {
        key: "size",
        label: "Rozměr",
        defaultValue: "90",
        options: [
          { value: "90", label: "90 × 200 cm" },
          { value: "140", label: "140 × 200 cm" },
          { value: "160", label: "160 × 200 cm" },
          { value: "180", label: "180 × 200 cm" },
        ],
      },
      {
        key: "sides",
        label: "Strany",
        defaultValue: "one",
        options: [
          { value: "one", label: "Jedna strana" },
          { value: "both", label: "Obě strany" },
        ],
      },
    ],
    extras: [
      { key: "mites", label: "Ošetření proti roztočům", hint: "Vhodné pro alergiky" },
      { key: "stains", label: "Silné skvrny", hint: "Moč, krev, pot" },
      { key: "odor", label: "Odstranění zápachu", hint: "Ozonové ošetření" },
    ],
  },
  chair: {
    kind: "chair",
    label: "Židle",
    labelPlural: "Židle",
    description: "Jídelní nebo kancelářská židle",
    params: [
      {
        key: "type",
        label: "Čalounění",
        defaultValue: "seat",
        options: [
          { value: "seat", label: "Jen sedák" },
          { value: "seatBack", label: "Sedák i opěradlo" },
          { value: "office", label: "Kancelářská" },
        ],
      },
    ],
    extras: [{ key: "stains", label: "Silné skvrny", hint: "Káva, mastnota" }],
  },
  other: {
    kind: "other",
    label: "Jiné",
    labelPlural: "Jiné",
    description: "Taburet, postel, autosedačka… ocenění podle fotky",
    params: [],
    extras: [],
    alwaysPhotoEstimate: true,
    requiresNote: true,
  },
};

export function getKindDef(kind: ItemKind): ItemKindDef {
  return CATALOG[kind];
}

export function optionLabel(kind: ItemKind, paramKey: string, value: string): string {
  const p = CATALOG[kind].params.find((x) => x.key === paramKey);
  return p?.options.find((o) => o.value === value)?.label ?? value;
}

export function extraLabel(kind: ItemKind, key: string): string {
  return CATALOG[kind].extras.find((x) => x.key === key)?.label ?? key;
}

export function defaultParams(kind: ItemKind): Record<string, string> {
  return Object.fromEntries(CATALOG[kind].params.map((p) => [p.key, p.defaultValue]));
}
