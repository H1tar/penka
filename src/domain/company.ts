import { z } from "zod";

export const companySchema = z.object({
  brandName: z.string().trim().min(2).max(60),
  tagline: z.string().trim().max(120),
  legalName: z.string().trim().max(120),
  ico: z
    .string()
    .trim()
    .regex(/^(\d{8})?$/, { error: "IČO má 8 číslic" }),
  dic: z
    .string()
    .trim()
    .regex(/^(CZ\d{8,10})?$/, { error: "DIČ ve tvaru CZ12345678" }),
  address: z.string().trim().max(200),
  phone: z.string().trim().max(30),
  email: z.union([z.literal(""), z.email({ error: "Zkontrolujte e-mail" })]),
  serviceArea: z.string().trim().max(200),
  openingHours: z.string().trim().max(120),
  /** Akcentová barva značky (hex) */
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, { error: "Barva ve tvaru #2F7FC1" }),
  /** Text odpovědi, který vidí zákazník po odeslání */
  responsePromise: z.string().trim().max(160),
});
export type Company = z.infer<typeof companySchema>;

export const EMPTY_COMPANY: Company = {
  brandName: "Pěnka",
  tagline: "Čištění a uskladnění nábytku u vás doma",
  legalName: "",
  ico: "",
  dic: "",
  address: "",
  phone: "",
  email: "",
  serviceArea: "",
  openingHours: "Po–Pá 8–18",
  accentColor: "#2F7FC1",
  responsePromise: "Ozveme se vám do 2 hodin v pracovní době.",
};
