import type { Vec3 } from "@seki/core";
import type { SimContext } from "../context";
import { offend } from "../street";
import type { TrafficHit } from "./world-car";

/*
 * Her car rams a patrol car of Tessen's (ADR-0116 stage 8c2): an assault on the police (`policeAssault`, heat 2), which
 * the rammed car's crew reports seeing her or not (`Offence.crew`). The contact is the body's against the street's
 * vehicles (`collideTraffic`): the patrols on their beats are of the traffic. The units on calls are cars with physics,
 * which meet her car as bodies since stage 6e (`car-pair.ts`): a crash, no ramming of them yet (only the traffic's are).
 */

/** The closing speed past which her car's hit on a patrol car is ramming it (m/s, some 15 km/h): a bump while parking is none. */
export const RAM_SPEED = 4;

/** Is the crash hers to answer for: her own speed into the other and the closing speed both past `past` (m/s), a ram's by default? */
export const crashIsHers = (own: number, closing: number, past = RAM_SPEED): boolean => own > past && closing > past;

/**
 * Her car's hardest hit on the traffic's vehicles in the step (`collideTraffic`, at `at`): an assault on the police if it
 * was a patrol car and the crash hers (`crashIsHers`) along the contact's normal, not the line between the cars' middles
 * (G-1789: square into the side of the rear half of one driving is ramming it, a scrape along its side is none; G-1786:
 * a patrol driving into her standing car is none, a nudge into the back of one driving away is none).
 */
export const rammedPolice = (ctx: SimContext, hit: TrafficHit, at: Vec3): void => {
  const v = hit.vehicle;
  if (hit.other === null || !v?.st.patrol) return;
  const rammed = ctx.session.street.rammedCars;
  if (rammed.has(v.st) || !crashIsHers(hit.own, hit.speed)) return;
  // One report a car (as a shot through it, `shotCars`): pushed on, it is the same ramming. Back from its timetable
  // with the same id it is another car (G-1809).
  rammed.add(v.st);
  offend(ctx, "policeAssault", at, undefined, undefined, { atWheel: true, crew: hit.other });
};
