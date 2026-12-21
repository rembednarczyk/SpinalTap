import type { RouteUse } from "../content/traffic-lane";
import { deriveRandom } from "../rng/derive-random";

/*
 * Who drives a vehicle of the street's traffic (ADR-0133 point 5, stage P2b2): a Type Object of the numbers its driver
 * keeps, drawn once as the vehicle comes from a stream of its own (`deriveRandom`), so the draws of its lane, model, paint
 * and pace are those they were. The user's answers to questions 2 and 3 of ADR-0133 (19.12).
 */

export interface DriverProfile {
  readonly name: "civil" | "bold" | "trolley";
  /**
   * Its reaction time T (s), the gap it keeps behind the one ahead and its reaction's way before something standing
   * (art. 19 ust. 2 pkt 3 PoRD gives no number in town; Gipps's T, ADR-0133 point 3).
   */
  readonly reaction: number;
  /** The most it drives over the place's limit catching up with its timetable, as a share of the limit (art. 20 PoRD: 1). */
  readonly overLimit: number;
}

/**
 * A civil driver keeping to the code: T = 1.0 s, about 16 m behind the one ahead at 50 km/h (question 3; art. 19 ust. 3a
 * gives 1.8 s on motorways only), never over the limit (art. 20).
 */
export const CIVIL: DriverProfile = { name: "civil", reaction: 1, overLimit: 1 };
/**
 * A bold civil driver (question 2): T = 0.6 s and up to 1.15 × the limit, against art. 19 ust. 2 pkt 3 and art. 20 PoRD
 * (the table of departures in ADR-0133); it still gives way to a pedestrian and to a siren as every driver does.
 */
export const BOLD: DriverProfile = { name: "bold", reaction: 0.6, overLimit: 1.15 };
/** A trolleybus's driver: T = 1.5 s (question 3), a long heavy vehicle with standing passengers; never over the limit. */
export const TROLLEY: DriverProfile = { name: "trolley", reaction: 1.5, overLimit: 1 };

/**
 * The share of the cars' civil drivers that are bold (question 2 of ADR-0133: about 10%). None for now (ADR-0133 P2b2):
 * drawn at 0.1 two of the traffic's tests of one seed each went red, a car waiting behind a wreck for a gap in the lane
 * beside past their 9 s and two vehicles meeting on Bolesława Prusa's bend (G-744's kind, both civil), so the draw waits
 * for them (ADR-0133 P2b3, the branch `feat/adr0133-p2b2-bold`).
 */
export const BOLD_SHARE = 0;

/**
 * The driver of vehicle `index` of the lane whose table row is `id` (`use` its use) in the game of `seed`: a trolleybus's
 * its own; a car's drawn from `traffic-driver:<id>:<index>`, bold with the chance `BOLD_SHARE` (none till stage P2b3, about
 * one in ten after it); a delivery van's and a patrol's civil (Tessen's own profile comes with stage P4).
 */
export const driverOf = (seed: number, id: string, use: RouteUse, index: number, patrol: boolean): DriverProfile => {
  if (patrol) return CIVIL;
  if (use === "trolley") return TROLLEY;
  if (use !== "cars") return CIVIL;
  return deriveRandom(seed, `traffic-driver:${id}:${index}`).next() < BOLD_SHARE ? BOLD : CIVIL;
};

/** The reaction time T of the driver of a vehicle (s): its own, a civil driver's where none was drawn (`VehicleState.driver`). */
export const reactionOf = (st: { readonly driver?: DriverProfile }): number => (st.driver ?? CIVIL).reaction;
