import type { FactionId } from "@seki/core";

/**
 * The factions' colours the renderer dresses things in (pure data, no Babylon): Hebi's green of the street gang's
 * jackets, Tessen's navy of the corporation's security. Its gangers' jackets (`GARMENT_TINT`) and a car's stripe in a
 * faction's colours (`VehicleVariant.livery`: the Porsche 930's Lublin 2077 accents, 4.12) take them from here.
 */
export const FACTION_COLORS: Readonly<Partial<Record<FactionId, string>>> = {
  hebi: "#4fa85c",
  tessen: "#2f4a6b",
};
