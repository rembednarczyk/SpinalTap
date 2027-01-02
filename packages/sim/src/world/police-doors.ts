import { bodySpec, driverSeat } from "@seki/core";
import type { Entity } from "./components";
import type { CrewAct } from "./components/police";
import type { SimContext } from "./context";
import { STEP_HEIGHT } from "../systems/step";
import { BODY_RADIUS } from "../content/walker-size";
import { seatsOut } from "./police-seats";
import type { PoliceUnit } from "./police-unit";
import { type Gap, fits, floorOf, pushGap, solidGaps, standingCars } from "./vehicle/beside-car";
import { EXIT_OUT, doorSpot, exitSpot, goesThrough } from "./vehicle/door-approach";
import { type V3, attitude, toWorld, v3 } from "./vehicle/frame";
import type { CarState } from "./vehicle/state";

/*
 * By which door each of a patrol car's crew gets out and in (G-2345): his seat's, unless a fence, a wall or a parked car
 * stands there; then the one behind it on the other side, clear of the man of that side. Put out at his own door whatever
 * stood there, one stood in the fence for as long as the unit secured the place. A pure function of how the car stands and of what does not
 * move about it, so a loaded game has the same and nothing is saved.
 */

export type Flat = { readonly x: number; readonly z: number };
export type Parked = Flat & { readonly yaw: number };
export type Car = Entity & { car: CarState };

/** How far from the car's side a crew member stands at its door (m). */
const AT_DOOR = 0.5;
/** How far behind a side's front door the man of the other side uses it (m): over two bodies' radii, and short of the car's tail. */
const BEHIND = 0.9;
/** What stands by a car's doors is this near its middle (m). */
const BY_CAR = 3;

/** A door of the car: on its `right` side, and how far `back` of that side's front one (m). */
export interface CrewDoor {
  readonly right: boolean;
  readonly back: number;
}

/** The point `x` m to the right of the middle of a car parked at `car` and `z` m ahead. */
const inFrame = (car: Parked, x: number, z: number): Flat => ({ x: car.x + Math.cos(car.yaw) * x + Math.sin(car.yaw) * z, z: car.z - Math.sin(car.yaw) * x + Math.cos(car.yaw) * z });

/** The door of the man of seat `seat` (0 the driver's, on the left) of a car parked at `car`, its middle at `y`; `clear`, none that it does not hold of. */
export const crewDoor = (ctx: SimContext, car: Parked, y: number, seat: number, clear: (d: CrewDoor) => boolean = () => true): CrewDoor => {
  const own = { right: seat === 1, back: 0 };
  const other = { right: !own.right, back: BEHIND };
  const { walls, parked } = solidGaps(ctx, car, BY_CAR, ctx.streamer.ground.heightAt(car.x, car.z, y + STEP_HEIGHT));
  const s = driverSeat(bodySpec("tessen-hover"));
  const free = (d: CrewDoor): boolean => {
    const p = inFrame(car, (s.x - EXIT_OUT) * (d.right ? -1 : 1), s.z - d.back);
    return clear(d) && fits([...walls, ...parked], p) && !walls.some((g) => goesThrough(g, car, p));
  };
  return !free(own) && free(other) ? other : own;
};

/** Where one stands by the door `d` of a car parked at `car`. */
export const doorOf = (car: Parked, d: CrewDoor): Flat => inFrame(car, (bodySpec("tessen-hover").half.x + AT_DOOR) * (d.right ? 1 : -1), -d.back);

const standingAs = (car: Car): Parked => ({ x: car.position.x, z: car.position.z, yaw: attitude(car.car.q).yaw });

/** The door of the man of seat `seat` of the car `car` where it stands, as `crewDoor`. */
export const doorNow = (ctx: SimContext, car: Car, seat: number, clear?: (d: CrewDoor) => boolean): CrewDoor => crewDoor(ctx, standingAs(car), car.position.y, seat, clear);

/**
 * The one he gets in by: with a car standing so near that he is pushed off where its clip starts, the other side's (G-2366). He
 * got out before it came, and walked at that place for good. Their own car, over a body's radius off it, is no matter.
 */
export const doorIn = (ctx: SimContext, car: Car, seat: number): CrewDoor => {
  const by: Gap[] = standingCars(ctx, floorOf(car)).map((c) => pushGap(c, c.yaw, c.hx, c.hz));
  return doorNow(ctx, car, seat, (d) => by.every((g) => g(inBy(car, d)) >= BODY_RADIUS));
};

/** How far what goes on at `d` lies from where it does at that side's front door, in the world. */
export const behind = (car: Car, d: CrewDoor): V3 => toWorld(car.car.q, v3(0, 0, -d.back));

/** Where the clip of getting in starts at `d`, as `doorSpot`. */
export const inBy = (car: Car, d: CrewDoor): Flat => {
  const [at, off] = [doorSpot(car.car, d.right), behind(car, d)];
  return { x: at.x + off.x, z: at.z + off.z };
};

/** Where the clip of getting out by `d` leaves him, as `exitSpot`, in the world. */
export const outBy = (car: Car, d: CrewDoor): Flat => {
  const [at, off] = [exitSpot(car.car, d.right), behind(car, d)];
  return { x: car.position.x + at.x + off.x, z: car.position.z + at.z + off.z };
};

/** The door whoever is in the clip `a` at the car's door uses: by the side it is on, the other than his seat's or his own. */
export const doorOfAct = (u: PoliceUnit, a: CrewAct): CrewDoor => ({ right: a.right, back: a.right === (seatsOut(u)[u.crew.indexOf(a.key)] === 1) ? 0 : BEHIND });
