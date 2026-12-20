/**
 * A street driver's gap and speed under the Polish highway code (ADR-0133 point 3, stage P2a).
 *
 * The code gives no gap in metres in town: art. 19 ust. 2 pkt 3 PoRD asks for "the gap needed to avoid a collision
 * should the vehicle ahead brake or stop". The gap is read off the speed by the car-following model of Gipps
 * (P. G. Gipps, Transportation Research B 15, 1981): the driver brakes `reaction` s after the one ahead starts to, both at
 * `brake`, and comes to rest `s0` short of it. At equal speeds that is about s0 + v·T (IDM's s0 and T, Treiber 2000).
 */

/** Town's speed limit (m/s): art. 20 ust. 1 PoRD, 50 km/h in a built-up area. */
export const CITY_LIMIT = 50 / 3.6;

/**
 * A civil driver's reaction time T (s): rule of the game (art. 19 ust. 2 pkt 3 PoRD gives no number), the user's answer
 * to question 3 of ADR-0133 (19.12): 1.0 s, about 16 m at 50 km/h; art. 19 ust. 3a gives 1.8 s on motorways only.
 */
export const CIVIL_REACTION = 1;

/**
 * The most a driver may drive at `gap` m behind something going its way at `lead` m/s (0: standing) and stop `s0`
 * short of it should it brake at once, the driver braking `reaction` s later, both at `brake` m/s² (Gipps 1981):
 * v = −b·T + √((b·T)² + 2·b·(gap − s0) + lead²). At or within `s0` none.
 */
export const safeSpeed = (gap: number, lead: number, s0: number, brake: number, reaction: number = CIVIL_REACTION): number => {
  if (gap <= s0) return 0;
  const bt = brake * reaction;
  return -bt + Math.sqrt(bt * bt + 2 * brake * (gap - s0) + lead * lead);
};
