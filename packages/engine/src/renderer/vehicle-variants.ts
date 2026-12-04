import type { VehicleModel } from "@seki/core";
import { propHash } from "./city-props";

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
}

/** The user's sports car (Cyberpunk car, 4d_Bob), near at some 4 thousand triangles: every vehicle of the street wears it but the trolleybus (decision of 19.11). */
const CYBER: readonly VehicleVariant[] = [{ key: "veh-cyber", weight: 1 }];
/**
 * The cars of the user's Drive pack (4.12, "option 3": each look with its close-up in a file of its own,
 * `city/vehicles/<key>.glb`) beside the sports car, on the bodies they fit: Lionsharp Studios' Porsche
 * 911 930 Turbo on the sedan's and the hatchback's, Karol Miklas's Datsun 240K GT (4.46 m long) on the
 * sedan's alone (4.5 m; on the hatchback's 4.1 m it would be 9 % short at its height). Without its file a
 * look is not picked.
 */
const CARS: readonly VehicleVariant[] = [...CYBER, { key: "veh-porsche", weight: 1 }];
const SEDANS: readonly VehicleVariant[] = [...CARS, { key: "veh-datsun", weight: 1 }];

export const VEHICLE_VARIANTS: Readonly<Record<VehicleModel, readonly VehicleVariant[]>> = {
  sedan: SEDANS,
  hatchback: CARS,
  // A taxi in the city's amber.
  taxi: [{ key: "veh-cyber", weight: 1, paint: 4 }],
  van: CYBER,
  delivery: CYBER,
  // Yo.Ri's РоАЗ-5236 in MPK Lublin's livery (4.12); without the file the procedural one.
  trolleybus: [{ key: "veh-trolleybus", weight: 1 }],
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
