/** Barvy a vlastnosti materiálů nábytku (jedno místo pro celý 3D vzhled). */
export const FABRICS: Record<string, { color: string; roughness: number; sheen?: number }> = {
  fabric: { color: "#c6b49c", roughness: 0.95, sheen: 0.4 },
  microfiber: { color: "#9aa6b2", roughness: 0.9, sheen: 0.5 },
  velvet: { color: "#7f927b", roughness: 0.75, sheen: 1 },
  leather: { color: "#8a5a38", roughness: 0.42 },
};
export const WOOD = "#9b7350";
export const METAL = "#3a3a3c";
export const MATTRESS = "#f1eee8";
export const MATTRESS_PIPING = "#cfd8e0";
