import type { VehicleModel } from "@seki/core";
import { propHash } from "./city-props";
import { FACTION_COLORS } from "./faction-colors";

/**
 * The looks of the street's vehicles (ADR-0058 stage 4). The simulation gives a vehicle its body
 * (`VehicleModel`, `VEHICLE_SIZE`: collision and size) and a tint seed; the renderer picks one of
 * the body's looks from the seed, fitted to the body. So the sim's vehicles, where they drive and
 * park (OSM roads, kerb strips, delivery routes on the pedestrian streets, the trolleybus lines),
 * stay as they are and the golden hashes do not change: a garbage truck is a delivery body, an
 * SUV or a pickup a van's. Pure data, no Babylon.
 */
export interface VehicleVariant {
  /** The near model: a car of the city kit (`car-*`) or of `vehicle-props.glb` (`veh-*`); its phone and far versions are `<key>-lite` and `<key>-far` there. */
  readonly key: string;
  /** How often it is picked among the body's looks. */
  readonly weight: number;
  /** A paint of its own (an index of `PAINTS`) instead of the seed's: the city's garbage trucks are amber. */
  readonly paint?: number;
  /** Tints of its own by swatch over the paint's (a stripe in a faction's colours), as the trolleybus's livery. */
  readonly livery?: Readonly<Record<string, string>>;
}

/**
 * The tint that turns a swatch of colour `swatch` into `want` (a tint multiplies its swatch's colour per channel,
 * as far as it goes): the Porsche 930's stripe (Lublin 2077's accents, 4.12) on the `wall` swatch (#b4bac4) in
 * Hebi's green, whatever the car's paint.
 */
export const tintTo = (want: string, swatch: string): string => {
  const channel = (hex: string, k: number): number => parseInt(hex.slice(1 + 2 * k, 3 + 2 * k), 16);
  const tint = [0, 1, 2].map((k) => Math.min(255, Math.round((255 * channel(want, k)) / Math.max(1, channel(swatch, k)))));
  return `#${tint.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
};

/**
 * The Porsche 930's Lublin 2077 accents (the user's decision of 4.12): its stripe (the swatch `wall` of its files,
 * `tools/city_vehicle_accents.py`) in Hebi's green, the street gang's (it holds the car wash's yard).
 */
const PORSCHE_LIVERY: Readonly<Record<string, string>> = { wall: tintTo(FACTION_COLORS.hebi ?? "#b4bac4", "#b4bac4") };

/**
 * Tessen's patrol car's paint (ADR-0116 §7): Tessen's navy as a street car's paint (`PAINTS`), the colour as seen. As
 * on theirs, its files keep the light's headroom: the palette's swatch `paint` (#c8ccd4) of the near versions and its
 * close-up skin's body grey (0.6, `tools/city_vehicle_skin.py` `BODY`) times its shading (`city_vehicle_hover_table.py`),
 * so it shows as dark as a navy civilian car beside it (the verifier of #1378: as the colour itself, 1.3-1.7 times
 * lighter).
 */
const TESSEN_LIVERY: Readonly<Record<string, string>> = { paint: FACTION_COLORS.tessen ?? "#c8ccd4" };

/**
 * The Kozioł GT, the user's sports car (4d_Bob's Cyberpunk car; named for the goat of Lublin's arms, the user's decision
 * of 6.12), near at some 4 thousand triangles: every vehicle of the street wears it but the trolleybus (decision of 19.11).
 */
const KOZIOL: readonly VehicleVariant[] = [{ key: "veh-koziol", weight: 1 }];
/**
 * The cars of the user's Drive pack (4.12, "option 3": each look with its close-up in a file of its own,
 * `city/vehicles/<key>.glb`) beside the sports car, on the bodies they fit: Lionsharp Studios' Porsche
 * 911 930 Turbo on the sedan's and the hatchback's, Karol Miklas's Datsun 240K GT on a body of its own
 * (`datsun`, the real car's 4.46 x 1.63 m: on the sedan's it was 1.82 m wide; the user's decision of 4.12),
 * which a third of the drawn sedans get (`bodyOf` in core). Without its file a look is not picked.
 */
const CARS: readonly VehicleVariant[] = [...KOZIOL, { key: "veh-porsche", weight: 1, livery: PORSCHE_LIVERY }];

export const VEHICLE_VARIANTS: Readonly<Record<VehicleModel, readonly VehicleVariant[]>> = {
  sedan: CARS,
  hatchback: CARS,
  // A taxi in the city's amber.
  taxi: [{ key: "veh-koziol", weight: 1, paint: 4 }],
  van: KOZIOL,
  delivery: KOZIOL,
  // Yo.Ri's РоАЗ-5236 in MPK Lublin's livery (4.12); without the file the procedural one.
  trolleybus: [{ key: "veh-trolleybus", weight: 1 }],
  // Only its own look: before its file the kit's sedan in its size (`KIT_CARS`).
  datsun: [{ key: "veh-datsun", weight: 1 }],
  // Tessen's patrol car (ADR-0116): Karol Miklas's Merc Hovercar in Tessen's navy (stage 2); only this body wears it,
  // and nothing puts the body on the road before stage 3.
  "tessen-hover": [{ key: "veh-tessen", weight: 1, livery: TESSEN_LIVERY }],
  // The civilian hovercar (ADR-0116 stage 7a): Karol Miklas's Cyberpunk Hovercar in the street's paints.
  "cyber-hover": [{ key: "veh-cyber", weight: 1 }],
};

/**
 * The trolleybus's livery by swatch, MPK Lublin's (the user's photo of 4.12, car 4035): white band, red roof
 * and top band, green skirt; its windows' band is the palette's black. A tint multiplies its swatch's own
 * colour (`paint` #c8ccd4, `wall` #b4bac4, `wall-dark` #868c98), so each is the photo's colour (white
 * #dcdfde, red #e72a34, green #25a63c) divided by it, as far as the swatch goes: white #c8ccd4, red #b42a34,
 * green #258c3c on the body. Before (4.12, first cut) the photo's colours went in as tints, and the green
 * came out bottle green (#114722).
 */
export const TROLLEY_LIVERY: Readonly<Record<string, string>> = { paint: "#ffffff", wall: "#ff3a44", "wall-dark": "#46ff64" };

/**
 * The look of a body for a tint seed, among those whose model has loaded (`has`); null when none
 * has (the trolleybus before its file: the procedural one). The same seed always gets the same look.
 */
export const pickVariant = (model: VehicleModel, tint: number, has: (key: string) => boolean): VehicleVariant | null => {
  const pool = VEHICLE_VARIANTS[model].filter((v) => has(v.key));
  const total = pool.reduce((s, v) => s + v.weight, 0);
  if (total <= 0) return null;
  let at = propHash(tint >>> 0, 11) % total;
  for (const v of pool) {
    if (at < v.weight) return v;
    at -= v.weight;
  }
  return null;
};
