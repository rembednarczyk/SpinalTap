import re
R='/home/user/SpinalTap/.claude/worktrees/obejscie/packages/sim/src/'
def ed(p,prs):
    s=open(R+p).read()
    for a,b in prs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    open(R+p,'w').write(s)
ed('world/vehicle/beside-car.ts',[
('''/** The floor under a car with physics''','''/** The same as the push off a car has it (`traffic-push.ts`): its box is wider by a body's radius, square at its corners. */
export const pushGap = (at: P2, yaw: number, hx: number, hz: number): Gap => {
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  return (p) => {
    const [dx, dz] = [p.x - at.x, p.z - at.z];
    return Math.max(0, Math.abs(dx * tz - dz * tx) - hx, Math.abs(dx * tx + dz * tz) - hz);
  };
};

/** The floor under a car with physics'''),
('''/** Everything within `reach`''','''/** A car slower than this stands (m/s). */
export const STANDS = 0.3;

/** A car standing in the street: its middle, its heading and the halves of its box's width and length (m). */
export interface StandingCar extends P2 {
  readonly yaw: number;
  readonly hx: number;
  readonly hz: number;
}

/** Those of the street's vehicles and of the cars with physics that stand on the floor `y`, without `self`. */
export const standingCars = (ctx: SimContext, y: number, self: EntityId | null = null): StandingCar[] => {
  const out: StandingCar[] = [];
  const level = (floor: number): boolean => Math.abs(floor - y) < BODY.height;
  for (const v of ctx.world.with("vehicle")) {
    if (v.id !== self && Math.abs(v.vehicle.v) < STANDS && level(v.position.y)) out.push({ x: v.position.x, z: v.position.z, yaw: v.yaw, hx: v.vehicle.half.w, hz: v.vehicle.half.l });
  }
  for (const e of ctx.world.with("car") as Iterable<Entity & { car: CarState }>) {
    const { x, z } = bodySpec(e.car.model).half;
    if (e.id !== self && Math.hypot(e.car.vel.x, e.car.vel.z) < STANDS && level(floorOf(e))) out.push({ x: e.position.x, z: e.position.z, yaw: e.yaw, hx: x, hz: z });
  }
  return out;
};

/** Everything within `reach`'''),
])
ed('systems/ai/round-cars.ts',[
('''import { type Vec3, bodySpec } from "@seki/core";
''','''import type { Vec3 } from "@seki/core";
'''),
('''import type { Entity } from "../../world/components";
''',''),
('fitsPiece, floorOf, offBy, offThem, solidGaps }','fitsPiece, offBy, offThem, pushGap, solidGaps, standingCars }'),
('''import type { CarState } from "../../world/vehicle/state";
''',''),
('''/** A car slower than this stands (m/s). */
const STANDS = 0.3;
''',''),
('''  /** Is a body at `p` let stand by it: the push has the car's box wider by the body's radius, square at its corners. */
  readonly lets: (p: P2) => boolean;
''','''  /** How far off it a point is, as the push has it. */
  readonly push: Gap;
'''),
('''  const lets = (p: P2): boolean => {
    const [dx, dz] = [p.x - at.x, p.z - at.z];
    return Math.max(Math.abs(dx * tz - dz * tx) - hx, Math.abs(dx * tx + dz * tz) - hz) >= BODY_RADIUS;
  };
''',''),
('hx, l), lets, corners','hx, l), push: pushGap(at, yaw, hx, hz), corners'),
('''{ ...standing(at, 0, r, r), lets: () => true, gap: (p) => Math.max(0, Math.hypot(p.x - at.x, p.z - at.z) - r) });''','''{ ...standing(at, 0, r, r), gap: (p) => Math.max(0, Math.hypot(p.x - at.x, p.z - at.z) - r), push: () => Infinity });'''),
('c.lets(p)','c.push(p) >= BODY_RADIUS'),
('''  const cars: (P2 & { readonly s: () => Standing })[] = [];
  const level =''','''  const cars = standingCars(ctx, from.y);
  const level ='''),
('''  for (const v of ctx.world.with("vehicle")) if (Math.abs(v.vehicle.v) < STANDS && level(v.position.y)) cars.push({ x: v.position.x, z: v.position.z, s: () => standing(v.position, v.yaw, v.vehicle.half.w, v.vehicle.half.l) });
  for (const e of ctx.world.with("car") as Iterable<Entity & { car: CarState }>) {
    const { x, z } = bodySpec(e.car.model).half;
    if (Math.hypot(e.car.vel.x, e.car.vel.z) < STANDS && level(floorOf(e))) cars.push({ x: e.position.x, z: e.position.z, s: () => standing(e.position, e.yaw, x, z) });
  }
''',''),
('const out = seen.map((c) => c.s());','const out = seen.map((c) => standing(c, c.yaw, c.hx, c.hz));'),
])
s=open(R+'systems/ai/round-cars.ts').read()
s=s.replace('import { type Gap, type P2,','import { type Gap, type P2, STANDS,'); open(R+'systems/ai/round-cars.ts','w').write(s)
ed('world/police-doors.ts',[
('import { fits, solidGaps } from','import { type Gap, fits, pushGap, solidGaps, standingCars } from'),
('''import { seatsOut } from''','''import { BODY_RADIUS } from "../content/walker-size";
import { seatsOut } from'''),
('''/** The door of the man of seat `seat` (0 the driver's, on the left) of a car parked at `car`, its middle at `y`. */
export const crewDoor = (ctx: SimContext, car: Parked, y: number, seat: number): CrewDoor => {''','''/** The door of the man of seat `seat` (0 the driver's, on the left) of a car parked at `car`, its middle at `y`; `clear`, none that it does not hold of. */
export const crewDoor = (ctx: SimContext, car: Parked, y: number, seat: number, clear: (d: CrewDoor) => boolean = () => true): CrewDoor => {'''),
('return fits([...walls','return clear(d) && fits([...walls'),
('''/** How far what goes on at''','''/**
 * The one he gets in by: with a car standing so near that he is pushed off where its clip starts, the other side's (G-2366). He
 * got out before it came, and walked at that place for good.
 */
export const doorIn = (ctx: SimContext, car: Car, seat: number): CrewDoor => {
  const by: Gap[] = standingCars(ctx, floorOf(car), car.id).map((c) => pushGap(c, c.yaw, c.hx, c.hz));
  return crewDoor(ctx, standingAs(car), car.position.y, seat, (d) => by.every((g) => g(inBy(car, d)) >= BODY_RADIUS));
};

/** How far what goes on at'''),
])
s=open(R+'world/police-doors.ts').read()
s=s.replace('import { type Gap, fits, pushGap','import { type Gap, fits, floorOf, pushGap')
open(R+'world/police-doors.ts','w').write(s)
ed('world/police-crew.ts',[
('doorNow, doorOf, doorOfAct','doorIn, doorNow, doorOf, doorOfAct'),
('return car ? inBy(car, doorNow(ctx, car, i))','return car ? inBy(car, doorIn(ctx, car, i))'),
('inBy(car, doorNow(ctx, car, seats[i]!))','inBy(car, doorIn(ctx, car, seats[i]!))'),
('''    if (u.acts.some((a) => a.key === key)) return;
    if (!standing(e) || !e.ai) return seatNow(u, key, "gone");
''','''    const act = u.acts.find((a) => a.key === key);
    if (act) {
      // On his last steps to the clip a car may stop there and push him off: by the other door then, or left behind (G-2366).
      if (!onTheWay(act.act) || (!waited && (!car || doorIn(ctx, car, seat).right === act.right))) return;
      u.acts.splice(u.acts.indexOf(act), 1);
      if (waited) return seatNow(u, key, "gone");
    }
    if (!standing(e) || !e.ai) return seatNow(u, key, "gone");
'''),
('''      const door = doorNow(ctx, car, seat);
      u.acts.push({ key, right: door.right, act: startAct("enter"''','''      const door = doorIn(ctx, car, seat);
      u.acts.push({ key, right: door.right, act: startAct("enter"'''),
])
