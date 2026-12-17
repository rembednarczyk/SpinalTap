import type { StrikeKind, VehicleModel } from "@seki/core";

/*
 * The front a pedestrian meets (ADR-0118) and the class of the throw it gives (Ravani, Brougham and
 * Mason 1981). The class follows the height of the bonnet's leading edge against the pedestrian's
 * centre of mass, the speed, where across the front the contact is and whether the car brakes.
 */

/** The pedestrian (ADR-0118): an adult of 75 kg and 1.75 m, the centre of mass at 55% of the height (Winter's anthropometry). */
export const PEDESTRIAN = { mass: 75, height: 1.75, com: 0.97 } as const;

/** A car's front for a pedestrian (m over the road): the bonnet's leading edge, the bonnet's length to the windscreen's base, that base's height, the roof. */
export interface StrikeFront {
  readonly edge: number;
  readonly bonnet: number;
  readonly screen: number;
  readonly roof: number;
}

/**
 * Every drivable street body wears the low sports car (decision of 19.11, a Countach's 1.07 m), so its
 * front is the sports car's whatever its box; the Datsun its own; the trolleybus a flat face; the Tessen
 * hovercar's nose at its hover of 0.6 m (ADR-0116 §1). A body with a look of its own gets its own row.
 */
const SPORTS: StrikeFront = { edge: 0.62, bonnet: 1.35, screen: 0.85, roof: 1.07 };
const FRONTS: Readonly<Partial<Record<VehicleModel, StrikeFront>>> = {
  datsun: { edge: 0.75, bonnet: 1.3, screen: 0.95, roof: 1.375 },
  trolleybus: { edge: 2.9, bonnet: 0, screen: 2.9, roof: 3.4 },
  "tessen-hover": { edge: 1.0, bonnet: 1.2, screen: 1.25, roof: 1.88 },
  // The civilian hovercar's high nose at its hover of 0.35 m (ADR-0116 stage 7a, measured on its bake): its edge
  // 1.0 m up, its canopy's foot 1.4 m behind it at 1.5 m, its top 1.9 m.
  "cyber-hover": { edge: 1.0, bonnet: 1.4, screen: 1.5, roof: 1.9 },
};

export const frontOf = (model: VehicleModel): StrikeFront => FRONTS[model] ?? SPORTS;

/** Where on the car the contact is: its front, a side, its rear (reversing). */
export type StrikeSide = "front" | "side" | "rear";

/** A front this high against the centre of mass throws the pedestrian ahead of it (Ravani: the edge at or above the centre). */
export const FORWARD_EDGE = 0.9;
/** From this share of the half width off the middle a front contact is at a corner: the fender vault. */
export const CORNER = 0.7;
/** From this speed (m/s, some 54 km/h) a low front carries the pedestrian onto the roof (no braking) or into a somersault (braking). */
export const VAULT_FROM = 15;

export interface StrikeSituation {
  /** The closing speed at the contact (m/s). */
  readonly speed: number;
  readonly front: StrikeFront;
  readonly side: StrikeSide;
  /** Across the front, -1 at its left corner .. 1 at its right. */
  readonly across: number;
  readonly braking: boolean;
  /** The pedestrian's centre of mass over the road (m). */
  readonly com?: number;
}

/** The trajectory class of a contact (pure; ADR-0118 table). */
export const strikeKind = (s: StrikeSituation): StrikeKind => {
  if (s.side === "rear") return "forward";
  if (s.side === "side") return "fender";
  if (s.front.edge >= FORWARD_EDGE * (s.com ?? PEDESTRIAN.com)) return "forward";
  if (Math.abs(s.across) > CORNER) return "fender";
  if (s.speed >= VAULT_FROM) return s.braking ? "somersault" : "roof";
  return "wrap";
};
