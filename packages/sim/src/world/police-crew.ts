import { type CarPose, type Vec3 } from "@seki/core";
import { BODY_RADIUS } from "../content/walker-size";
import type { Entity } from "./components";
import type { CrewAct } from "./components/police";
import type { SimContext } from "./context";
import { STEP_HEIGHT } from "../systems/step";
import { walkLength } from "../systems/ai/steering";
import { NEAR_WINDOW, outsideWindow } from "../systems/ai/nav-field";
import { type Spending, type Way, aStep, nearAhead } from "../systems/ai/near-ahead";
import { aboveGround } from "./ground";
import { type Car, type CrewDoor, type Flat, type Parked, behind, crewDoor, doorIn, doorNow, doorOf, doorOfAct, inBy, outBy } from "./police-doors";
import { CREW_SIZE, crewInside, seatNow, seatsOut, takeWheel } from "./police-seats";
import type { PoliceDispatch, PoliceUnit } from "./police-unit";
import { reinforcementEntity, securityKey } from "./reinforcements";
import { enemyScalingIn } from "./enemy-scaling";
import { incapacitated } from "./takedown";
import { fits, solidGaps } from "./vehicle/beside-car";
import { doorTarget, onTheWay, seatInWorld, startAct, stepAct } from "./vehicle/car-act";
import { doorFacing, stepApproach } from "./vehicle/door-approach";
import { driveModeOf } from "./vehicle/drive-mode";
import { attitude } from "./vehicle/frame";

/*
 * The crew of a patrol car of Tessen's on a call (ADR-0116 §4, stage 5b): two `tessen_guard`, the
 * coupé's two seats. They get out at `dismount` by their doors (the driver's on the left, the
 * other's on the right, or both on the side with room, `police-doors.ts`) and walk to the call's place on foot, round the walls by the navigation field
 * (the pedestrian streets and the Old Town too: the car stops on the carriageway nearest, `pullOver`),
 * where they stand by it while the unit secures it (`engage`). They are the security's backup of
 * ADR-0029, sent in as the heat's reinforcements are (`security:<n>@<since>`, G-202): saved with them,
 * counted in `HEAT_REINFORCEMENTS`, and fighting by the guards' AI (ADR-0089) when it comes to that.
 * At `remount` each walks back to the door on its side of the car and gets in there; one knocked out, dead or not back in
 * `CREW_WAIT` stays behind, the heat's (it goes home when nobody sees it, `crime-system`).
 * Stage 5b2: they get out and in with her clips (`car-act.ts`, the driver by the left door, the other
 * mirrored by the right one), the door of each side up while its clip plays; meanwhile a guard stands
 * where the clip has it and its mind waits (`atCarDoor`).
 */

/** It is at its door within this much of it (m), and steps onto the clip's spot from there: a guard stands at its post within 0.3 m (`HoldPosition`). */
const IN_REACH = 0.6;
/** Where the two stand at the call's place: this far to each side of it, across the way from the car (m). */
const BESIDE = 0.8;
/** More than this over or under the ground (m) a goal is on another floor to the guards' walk (`SAME_FLOOR`), which then goes straight at it. */
const OTHER_FLOOR = 1;
/** How long past its two seconds a unit waits for its crew to get back in (s). */
export const CREW_WAIT = 30;

const flat = (a: Flat, b: Flat): number => Math.hypot(a.x - b.x, a.z - b.z);

/** The keys of the crews out of their cars: the heat's own do not send them home. */
export const crewKeys = (d: PoliceDispatch): Set<string> => new Set(d.units.flatMap((u) => u.crew));

/** Where the man of seat `i` stands at the call's place: beside it, the two across the line from the car to it. */
const postOf = (car: Flat, at: Vec3, i: number): Vec3 => {
  const [dx, dz] = [at.x - car.x, at.z - car.z];
  const l = Math.hypot(dx, dz) || 1;
  const side = (i === 0 ? 1 : -1) * BESIDE;
  return { x: at.x - (dz / l) * side, y: at.y, z: at.z + (dx / l) * side };
};

/** `p` on the ground there, as the steering has it: the call's place may lie a slope or a bank off the level of his post. */
const onGround = (ctx: SimContext, p: Vec3): Vec3 => ({ ...p, y: p.y - aboveGround(ctx.world, p) });

/** How far off his post one stands at most where a wall or a post of the street's leaves his body no room on it (m), and the steps it is looked for by. */
const OFF_POST = 3;
const OFF_STEP = 0.25;
const ROUND = 12;

/** How often one with no way to his post, standing by his door, looks for one again (steps). */
const LOOK_AGAIN = 30;

/** Does he get on foot from `from` to `to`? Past the window of the steering it is not known, and he sets out. */
const reaches = (ctx: SimContext, from: Vec3, to: Vec3): boolean => outsideWindow(NEAR_WINDOW, from, to) || walkLength(ctx.world, from, to) < Infinity;

/**
 * The post itself where a body has room between the solids there and he gets to it from `door` and back, else the nearest
 * place by it of which both hold, on the car's side of equals (G-2318): with the post by a wall, or in it, he walked at it with
 * the wall across his way, ever slower along it. With none he stays by his `door`. Each way is told before it is searched
 * (`placesAhead`), the one back first: one field, the door's, tells it of them all. Where the `others` of his crew are headed
 * is no place for him: nearer than two bodies they pushed each other about it for good.
 */
function* roomSteps(ctx: SimContext, door: Vec3, post: Vec3, others: readonly Flat[] = []): Generator<Way, Vec3> {
  const { walls, parked } = solidGaps(ctx, post, OFF_POST + 1, ctx.streamer.ground.heightAt(post.x, post.z, post.y + STEP_HEIGHT));
  const gaps = [...walls, ...parked, ...others.map((o) => (p: Flat) => flat(p, o) - BODY_RADIUS)];
  for (let r = 0; r <= OFF_POST; r += OFF_STEP) {
    const ring = Array.from({ length: r === 0 ? 1 : ROUND }, (_, k): Vec3 => onGround(ctx, { x: post.x + r * Math.sin((2 * Math.PI * k) / ROUND), y: post.y, z: post.z + r * Math.cos((2 * Math.PI * k) / ROUND) }));
    for (const p of ring.sort((p, q) => flat(p, door) - flat(q, door))) {
      if (!fits(gaps, p)) continue;
      yield [p, door];
      if (!reaches(ctx, p, door)) continue;
      yield [door, p];
      if (reaches(ctx, door, p)) return p;
    }
  }
  return door;
}

/** The place such a search ends with, at once. */
const found = (steps: Generator<Way, Vec3>): Vec3 => {
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
};
const roomBy = (ctx: SimContext, door: Vec3, post: Vec3, others: readonly Flat[]): Vec3 => found(roomSteps(ctx, door, post, others));

/** The door of seat `i` of the car parked at `car`, on the ground. */
const doorOnGround = (ctx: SimContext, car: Parked, i: number, y: number): Vec3 => onGround(ctx, { ...doorOf(car, crewDoor(ctx, car, y, i)), y });

/** The place by `post` he goes to from `door` (`roomSteps`), or the post with no way to it or none back: the car drives on for a nearer one. */
function* placeSteps(ctx: SimContext, door: Vec3, post: Vec3): Generator<Way, Vec3> {
  for (const [from, to] of [[door, post], [post, door]] as const) {
    yield [from, to];
    if (!reaches(ctx, from, to)) return post;
  }
  const place = yield* roomSteps(ctx, door, post);
  return place === door ? post : place;
}

/** Where each of the crew in `car`, as it stands, gets out by his door and where his post at the call's place is, both on the ground. */
const doorsAndPosts = (ctx: SimContext, u: PoliceUnit, car: Car): [Vec3, Vec3][] =>
  crewInside(u).map((i) => {
    return [onGround(ctx, { ...outBy(car, doorNow(ctx, car, i)), y: car.position.y }), onGround(ctx, postOf(car.position, u.call.at, i))];
  });

/** The way on foot of each of the crew in `car`, as it stands: from where he gets out by his door to his place by the call's. */
export const crewWays = (ctx: SimContext, u: PoliceUnit, car: Car): [Vec3, Vec3][] => doorsAndPosts(ctx, u, car).map(([door, post]) => [door, found(placeSteps(ctx, door, post))]);

/** Makes ahead a step's slice of the ways such a search goes through; are they all made? */
const ahead = (ctx: SimContext, steps: Generator<Way, Vec3>, spend: Spending): boolean => {
  for (let s = steps.next(); !s.done; s = steps.next()) if (!nearAhead(ctx.world, s.value, spend)) return false;
  return true;
};

/** With all of its crew's ways from where its car stands made, a unit looks for a new one this often (steps, G-2344). */
const WAYS_AGAIN = 15;
/** A car this far off where it stood then (m) stands elsewhere: its ways are looked for at once. */
const ELSEWHERE = 0.1;
/** The step each unit looks again at, and where its car stood; only of what is made ahead, so a loaded game goes the same without it. */
const made = new WeakMap<PoliceUnit, Flat & { readonly again: number }>();
const allMade = (ctx: SimContext, u: PoliceUnit, car: Flat): boolean => {
  const m = made.get(u);
  return !!m && ctx.tick < m.again && flat(m, car) < ELSEWHERE;
};
const restIf = (all: boolean, ctx: SimContext, u: PoliceUnit, { x, z }: Flat): void => void (all && made.set(u, { x, z, again: ctx.tick + WAYS_AGAIN }));

/** Makes ahead a step's slice of what the crew's places by the call's take (`near-ahead.ts`, G-2322), the car parked at `parked`, its middle at `y`, or about to. */
export const placesAhead = (ctx: SimContext, u: PoliceUnit, parked: Parked, y: number): void => {
  if (allMade(ctx, u, parked)) return;
  const spend = aStep();
  restIf(crewInside(u).every((i) => ahead(ctx, roomSteps(ctx, doorOnGround(ctx, parked, i, y), postOf(parked, u.call.at, i)), spend)), ctx, u, parked);
};

/** The same of its ways from the car where it stands on its way (`crewWays`), and back. */
export const waysAhead = (ctx: SimContext, u: PoliceUnit, car: Car): void => {
  const spend = aStep();
  doorsAndPosts(ctx, u, car).every(([door, post]) => ahead(ctx, placeSteps(ctx, door, post), spend));
};

/** The same of the ways of those out back to its doors: round the cars standing there too, where he leaves a straight one. */
export const doorsAhead = (ctx: SimContext, u: PoliceUnit, car: Car): void => {
  if (allMade(ctx, u, car.position)) return;
  const [seats, spend] = [seatsOut(u), aStep()];
  const all = members(ctx, u).every((e, i) => !standing(e) || nearAhead(ctx.world, [e.position, doorHome(ctx, u, car, inBy(car, doorIn(ctx, car, seats[i]!)))], spend, true));
  restIf(all, ctx, u, car.position);
};

/** The crew of `u` in the world, in its order (null for one gone). */
const members = (ctx: SimContext, u: PoliceUnit): (Entity | null)[] => {
  const all = ctx.world.with("security").entities;
  return u.crew.map((k) => all.find((e) => securityKey(e.security) === k) ?? null);
};

/** On its feet, its mind on: knocked out, dead or gone it is no crew of a car any more. */
const standing = (e: Entity | null): e is Entity => !!e && !!e.ai && !e.downed && (e.health?.current ?? 0) > 0;

/** Standing and his own master: held in her takedown or thrown down by a car (`incapacitated`) he plays no clip and gets in nowhere (G-1892). */
const able = (ctx: SimContext, e: Entity | null): e is Entity => standing(e) && !incapacitated(ctx, e);

/** Where those of the crew on their feet are headed, `but` for one of them. */
const homesOf = (ctx: SimContext, u: PoliceUnit, but?: Entity): Vec3[] => members(ctx, u).flatMap((e) => (standing(e) && e !== but ? [e.ai!.home] : []));

/**
 * The crews of the cars a squad of `size` comes in (ADR-0116 stage 6h, ADR-0082's numbers): a car for each `CREW_SIZE`
 * of it, the last with the rest (a squad of 3 is a car of two and a car of one).
 */
export const seatsFor = (size: number): number[] =>
  Array.from({ length: Math.ceil(size / CREW_SIZE) }, (_, i) => Math.min(CREW_SIZE, size - i * CREW_SIZE));

/**
 * The crew in the car `car` (`crewInside`) gets out by their doors with the clip of getting out, then walks to the call's
 * place: the two, or the one of a hunt's car short of them (stage 6h) or left of them (G-1896: the dead come back in none).
 */
export const crewOut = (ctx: SimContext, u: PoliceUnit, car: Car): void => {
  const watch = ctx.session.watch;
  // On the car's own level, as in 5b (the walk settles it on the ground); the clip's floor is the ground under the car.
  const [y, floor] = [car.position.y, driveModeOf(car.car).groundUnder(car.car)];
  for (const i of crewInside(u)) {
    const door = doorNow(ctx, car, i);
    watch.sent += 1;
    const g = reinforcementEntity(ctx.streamer.takeId(), watch.sent, ctx.tick, "tessen_guard", { ...outBy(car, door), y }, enemyScalingIn(ctx));
    if (g.ai) g.ai = { ...g.ai, home: roomBy(ctx, doorOnGround(ctx, { ...car.position, yaw: car.yaw }, i, car.position.y), postOf(car.position, u.call.at, i), homesOf(ctx, u)) };
    g.yaw = car.yaw;
    ctx.world.add(g);
    const key = securityKey(g.security!);
    u.crew.push(key);
    u.seats[i] = "out";
    u.acts.push({ key, right: door.right, act: startAct("exit") });
    pin(g, car, u.acts[u.acts.length - 1]!, door, floor);
  }
};

/** Where the man of seat `i` heads for now: his post by the place, or at `remount` his own door, whoever else is back in, late or dead (G-1294). */
const goalOf = (ctx: SimContext, u: PoliceUnit, car: Car | null, parked: Parked, i: number): Flat => {
  if (u.stage !== "remount") return postOf(parked, u.call.at, i);
  return car ? inBy(car, doorIn(ctx, car, i)) : doorOf(parked, crewDoor(ctx, parked, u.call.at.y, i));
};

/** His `door` as the place he heads for: on a slope the level of the call's place is another floor by it: he walked straight back, up to the first wall (G-2290). */
const doorHome = (ctx: SimContext, u: PoliceUnit, car: Car | null, door: Flat): Vec3 => {
  const apart = Math.abs(aboveGround(ctx.world, { x: door.x, y: u.call.at.y, z: door.z }));
  return { x: door.x, y: car && apart > OTHER_FLOOR ? car.position.y : u.call.at.y, z: door.z };
};

/**
 * Each of the crew on its feet and out of its clip heads for its goal (`goalOf`): its post, or its
 * door to get back in by; the guards' walk goes round the walls and round the cars standing there, its own among them
 * (`round-cars.ts`, G-2323). One its car `kept` by it
 * (`keepsCrew`) and not fighting drops any lead it had: the guards' AI walks to a lead before its post (G-1837).
 */
export const crewWalk = (ctx: SimContext, u: PoliceUnit, car: Car | null, parked: Parked, kept = false): void => {
  const seats = seatsOut(u);
  members(ctx, u).forEach((e, i) => {
    if (!standing(e) || !e.ai || u.acts.some((a) => a.key === u.crew[i])) return;
    if (kept && !e.ai.alerted && e.ai.lastKnown) e.ai = { ...e.ai, lastKnown: null, search: 0 };
    const goal = goalOf(ctx, u, car, parked, seats[i]!);
    let to: Vec3;
    if (u.stage === "remount") to = doorHome(ctx, u, car, goal);
    else {
      // The place by his post he is headed for already stands (`roomBy`); by his door for want of one, he looks again now and then.
      if (flat(e.ai.home, goal) <= OFF_POST + 1e-6 || (ctx.tick % LOOK_AGAIN !== 0 && flat(e.ai.home, doorOf(parked, crewDoor(ctx, parked, e.position.y, seats[i]!))) < IN_REACH)) return;
      to = roomBy(ctx, doorOnGround(ctx, parked, seats[i]!, e.position.y), { ...goal, y: u.call.at.y }, homesOf(ctx, u, e));
    }
    if (to.x !== e.ai.home.x || to.z !== e.ai.home.z) e.ai = { ...e.ai, home: to };
  });
};

/**
 * One step of getting back in: who is at its door (`goalOf`) starts the clip of
 * getting in there (gets in at once with no car's body), and is out of the world once it is through;
 * who is down or gone is no crew any more, who is held by her is waited for as one late (G-1892). True with all of them in, or left behind once `waited`
 * (`CREW_WAIT` is up); one in the clip is waited for.
 */
export const crewIn = (ctx: SimContext, u: PoliceUnit, car: Car | null, parked: Parked, waited: boolean): boolean => {
  const [keys, seats] = [[...u.crew], seatsOut(u)];
  members(ctx, u).forEach((e, i) => {
    const [key, seat] = [keys[i]!, seats[i]!];
    const act = u.acts.find((a) => a.key === key);
    if (act) {
      // On his last steps to the clip a car may stop there and push him off: by the other door then, or left behind (G-2366).
      if (!onTheWay(act.act) || (!waited && (!car || doorIn(ctx, car, seat).right === act.right))) return;
      u.acts.splice(u.acts.indexOf(act), 1);
      if (waited) return seatNow(u, key, "gone");
    }
    if (!standing(e) || !e.ai) return seatNow(u, key, "gone");
    if (!able(ctx, e) || flat(e.position, goalOf(ctx, u, car, parked, seat)) > IN_REACH) {
      if (waited) seatNow(u, key, "gone");
    } else if (!car) {
      ctx.world.remove(e);
      seatNow(u, key, "in");
    } else {
      // The last steps onto the spot where the clip starts, and the turn to face the car, as hers (`stepApproach`).
      const door = doorIn(ctx, car, seat);
      u.acts.push({ key, right: door.right, act: startAct("enter", 0, [inBy(car, door)]) });
    }
  });
  takeWheel(u);
  return u.crew.length === 0;
};

/** A guard in its clip at the car's door stands where the clip has it (on its own level), facing as it does, still: its mind waits (`atCarDoor`); `floor` the ground's by the door, the clip's. */
const pin = (e: Entity, car: Car, a: CrewAct, door: CrewDoor, floor: number): void => {
  const enter = a.act.kind === "enter";
  const { x, z } = enter ? inBy(car, door) : outBy(car, door);
  e.position = { x, y: e.position.y, z };
  e.prevPosition = { ...e.position };
  e.yaw = enter ? doorFacing(car.car, a.right) : car.yaw;
  e.prevYaw = e.yaw;
  if (e.velocity) e.velocity = { x: 0, y: 0, z: 0 };
  const [seat, off] = [seatInWorld(car.car, a.right), behind(car, door)];
  const pose: CarPose = { act: a.act.kind, t: a.act.t, yaw: attitude(car.car.q).yaw, seat: { x: seat.x + off.x, y: seat.y + off.y, z: seat.z + off.z }, floor, ...(a.right ? { side: "right" } : {}) };
  e.carPose = pose;
};

/**
 * Plays the crew's clips at the car's doors on by `dt` (ADR-0116 stage 5b2): who is through getting
 * out walks off, who is through getting in is out of the world. A guard down, held by her (G-1892) or gone meanwhile leaves
 * its clip; with no car's body (gone off the physics, far from her) each is through at once.
 */
export const stepCrewActs = (ctx: SimContext, u: PoliceUnit, car: Car | null, dt: number): void => {
  if (u.acts.length === 0) return;
  const all = ctx.world.with("security").entities;
  const floor = car ? driveModeOf(car.car).groundUnder(car.car) : 0;
  u.acts = u.acts.filter((a) => {
    const e = all.find((g) => securityKey(g.security) === a.key) ?? null;
    const fit = able(ctx, e);
    // On its last steps to the clip's spot: there, facing the car, it takes the clip's first pose; the clip plays from the next step.
    if (fit && car && onTheWay(a.act)) {
      if (stepApproach(e, a.act.walk!, car.car, dt, floor, a.right)) pin(e, car, a, doorOfAct(u, a), floor);
      return true;
    }
    const through = !fit || !car || stepAct(a.act, dt);
    if (fit && car) pin(e, car, a, doorOfAct(u, a), floor);
    if (!through) return true;
    if (e) delete e.carPose;
    if (a.act.kind === "enter" && fit) {
      ctx.world.remove(e);
      seatNow(u, a.key, "in");
    }
    return false;
  });
};

/** Where the car's doors are heading (the driver's, the other's): up for a clip played at it. */
export const crewDoors = (u: PoliceUnit): readonly [number, number] => {
  let [left, right] = [0, 0];
  for (const a of u.acts) {
    if (a.right) right = Math.max(right, doorTarget(a.act));
    else left = Math.max(left, doorTarget(a.act));
  }
  return [left, right];
};

/** Is `g` in a clip at its car's door (stage 5b2)? It stands still there and its mind waits. */
export const atCarDoor = (d: PoliceDispatch, g: Pick<Entity, "security">): boolean => {
  if (!g.security || d.units.length === 0) return false;
  const key = securityKey(g.security);
  return d.units.some((u) => u.acts.some((a) => a.key === key));
};
