import type { CrewSeat } from "@seki/core";
import type { PoliceUnit } from "./components/police";

/*
 * Who sits in a patrol car on a call (G-1391): the coupé's two seats, the driver's (0, by the left door) and the other's
 * (1, by the right one), each with its man `in` the car, `out` of it (his key in `PoliceUnit.crew`, which keeps the
 * seats' order) or `gone` (dead, knocked out, left behind, or a seat nobody came in). An empty `crew` alone says nobody is
 * out, not that anybody is in. The one answer to "is its crew in it" for its eyes (`police-sight`), a shot into it
 * (`police-shots`), its window's gunner and who gets out of it (`police-crew`).
 */

/** How many get out of a car: its driver and the other seat's. */
export const CREW_SIZE = 2;

/** The seats of a car with a crew of `size` in it: one alone is at its wheel. */
export const crewSeats = (size = CREW_SIZE): CrewSeat[] => Array.from({ length: CREW_SIZE }, (_, i) => (i < size ? "in" : "gone"));

const seatsAt = (u: Pick<PoliceUnit, "seats">, at: CrewSeat): number[] => u.seats.flatMap((s, i) => (s === at ? [i] : []));

/** The seats whose man sits in the car now (0 the driver's): empty, there is nobody in it. */
export const crewInside = (u: Pick<PoliceUnit, "seats">): number[] => seatsAt(u, "in");

/** The seat of each man out of the car, as `crew` has their keys. */
export const seatsOut = (u: Pick<PoliceUnit, "seats">): number[] => seatsAt(u, "out");

/** The man of the key `key` out of the car no more: back `in` it, or `gone`. */
export const seatNow = (u: PoliceUnit, key: string, now: "in" | "gone"): void => {
  const i = u.crew.indexOf(key);
  if (i < 0) return;
  u.seats[seatsOut(u)[i]!] = now;
  u.crew.splice(i, 1);
};

/** Nobody left to drive it (G-1896): the car stands where it is, on the hunt no more, till it is off the street unseen. */
export const deserted = (u: Pick<PoliceUnit, "seats">): boolean => u.seats.every((s) => s === "gone");

/** The one man left in the car sits over to its wheel, by whichever door he got in. */
export const takeWheel = (u: PoliceUnit): void => {
  if (u.crew.length === 0 && crewInside(u).length === 1) u.seats = crewSeats(1);
};
