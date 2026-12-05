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

/**
 * Tessen's lights (ADR-0116 §7): the red of its "TESSEN" neon on W-3 and the cyan of its office screens. Its patrol
 * car's LED sills and light bar wear them (`tools/city_vehicle_hover_table.py` reads them from here), the bar's halves
 * flashing in turn (`vehicle-hover-fx.ts`).
 */
export const TESSEN_LIGHTS: readonly [string, string] = ["#ff3030", "#45e8ff"];
