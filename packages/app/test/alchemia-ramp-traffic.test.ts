import { beforeAll, describe, expect, it } from "vitest";
import { type AudioPort, EMPTY_INPUT } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { P1, P1_CABINS, P1_RAMP, VIEW_HALF_ANGLE, type Entity, eyeOf, lineOfSight, p1RampY, TRAFFIC_ROUTES } from "@seki/sim";
import { CITY_BUILD_MS, FakeRender, buildCity, teleport } from "./story-helpers";
import { GameSession } from "../src/game-session";

/**
 * The cars of Alchemia's P-1 in the street's traffic (ADR-0074 §4, G-491, G-510), headless: seen
 * from T0's square by the ramp's trench, one comes along Bajkowskiego, turns onto the driveway and
 * down the ramp into the south hand-over cabin, another comes out of the north cabin, up the ramp
 * and away along Bajkowskiego, onto its right lane and south down Lubartowska past the deptak's
 * mouth (T-324); on the ramp's surface, never into another car, and neither comes or goes where
 * Seki on the square would see it. Since C7 (20.11) two cars a route, as the board's busy ramp: both
 * of each route's cars drive the ramp. A car out of sight comes back where its timetable is (the
 * traffic's rule), so one out of P-1 may turn up anywhere under the deck, not only in its cabin.
 */

const audio: AudioPort = { play() {}, stopAll() {} };
const IN = TRAFFIC_ROUTES.length - 2;
const OUT = TRAFFIC_ROUTES.length - 1;
/** Lubartowska (w40050981) south of Bajkowskiego, the cars' way since the deptak north of it (T-324). */
const SOUTH = { x: 440.5, z: -40 };
/** On T0 west of the ramp's trench, looking south-east to Bajkowskiego and the driveway. */
const ON_T0 = { x: 407, z: 0 };
const LOOK = Math.atan2(414 - ON_T0.x, -12 - ON_T0.z);

type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const start = () => {
  const session = new GameSession({
    render: new FakeRender(),
    audio,
    persistence: new SavePersistence(new MemorySaveStore()),
    ui: createUiStore(),
    story: STORY_SOURCE,
    // Seed 7 (was 77 until the chains' ids of ADR-0115 B3c5a drew the cars anew): with 77 the one out of P-1
    // waited at Lubartowska long enough to jump back onto its timetable (out of sight) past the mark south.
    seed: () => 7,
    now: () => new Date(2026, 9, 27),
    traffic: "high",
  });
  session.newGame();
  // From 21:00 to the morning's rush hour: a car on each of the ramp's routes.
  session.sim.enqueue({ type: "wait", minutes: 11 * 60 });
  session.step(EMPTY_INPUT);
  for (const g of [...session.sim.world.with("ai")]) session.sim.world.remove(g);
  teleport(session, ON_T0.x, ON_T0.z, LOOK);
  return session;
};

const cars = (session: GameSession): Car[] => [...session.sim.world.with("vehicle")];

/** Do two cars' footprints overlap (their rectangles, by the separating axes)? */
const overlap = (a: Car, b: Car): boolean => {
  const axes = [a.yaw, b.yaw].flatMap((y) => [[Math.sin(y), Math.cos(y)], [Math.cos(y), -Math.sin(y)]] as const);
  const reach = (c: Car, [ax, az]: readonly [number, number]) => {
    const [tx, tz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    return Math.abs(tx * ax + tz * az) * c.vehicle.half.l + Math.abs(tz * ax - tx * az) * c.vehicle.half.w;
  };
  return axes.every((ax) => Math.abs((b.position.x - a.position.x) * ax[0] + (b.position.z - a.position.z) * ax[1]) < reach(a, ax) + reach(b, ax));
};

/**
 * Would Seki on the square see a car at `p`: within 0.6 of the traffic's radius, in her view's cone
 * and nothing solid between her eye and it (the traffic's own rule, `inPlayerView`).
 */
const inSight = (session: GameSession, p: { x: number; y: number; z: number }): boolean => {
  const me = session.sim.player()!;
  const off = Math.atan2(p.x - me.position.x, p.z - me.position.z) - me.yaw;
  if (Math.hypot(p.x - me.position.x, p.z - me.position.z) >= 260 * 0.6 || Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > VIEW_HALF_ANGLE) return false;
  return lineOfSight(session.sim.world, eyeOf(me), { x: p.x, y: p.y + 1.25, z: p.z });
};

/**
 * One drive of the street from T0's square, stepped on only as far as a case below asks (G-1398: the two cases share
 * it and split its time, ADR-0046). Whichever case comes first steps from the start, so either holds alone.
 */
const watch = () => {
  const session = start();
  const lives = new Map<number, { route: number; seen: { x: number; y: number; z: number }[] }>();
  const done: { route: number; seen: { x: number; y: number; z: number }[] }[] = [];
  const comesOrGoes: string[] = [];
  const into: string[] = [];
  const offRamp: string[] = [];
  let before = new Map<number, { x: number; y: number; z: number }>();
  let i = 0;
  /** Each route's cars seen on the ramp (in, out), and the last of the four to get onto it. */
  const rampIds = [new Set<number>(), new Set<number>()] as const;
  let fourth: number | null = null;
  const lifes = () => [...done, ...lives.values()];
  const cabin = (c: (typeof P1_CABINS)[number], p: { x: number; z: number }) => p.x > c.minX && p.x < c.maxX && p.z > c.minZ && p.z < c.maxZ;
  // In: along Bajkowskiego west of the driveway, then all the way into the south cabin.
  const came = () => lifes().filter((l) => l.route === IN && l.seen.some((p) => p.z < -12 && p.x < 405) && l.seen.some((p) => cabin(P1_CABINS[0]!, p)));
  // Out: from under the deck (its north cabin, P-1's floor or the ramp's covered part, out of the street's sight) up the
  // ramp, south down Lubartowska and never onto the deptak north of Bajkowskiego.
  const underDeck = (p: { x: number; z: number }) =>
    cabin(P1_CABINS[1]!, p) || (p.x > P1.minX && p.x < P1.maxX && p.z > P1_RAMP.covered && p.z < P1.maxZ && p.x < P1_RAMP.maxX);
  const went = () => lifes().filter((l) => l.route === OUT && underDeck(l.seen[0]!) && l.seen.some((p) => Math.hypot(p.x - SOUTH.x, p.z - SOUTH.z) < 3));
  const onRampBox = (p: { x: number; z: number }) => p.x > P1_RAMP.minX && p.x < P1_RAMP.maxX && p.z > P1_RAMP.top && p.z < P1_RAMP.foot;
  const step = () => {
    session.step(EMPTY_INPUT);
    // Without the walkers and gangers T0's chunks bring in at the first step: no car gives them way here (every car's
    // pose at every step the same with them and without), and their minds and steps were half of this test's time.
    if (i === 0) for (const b of [...session.sim.world.with("body")]) if (!b.player) session.sim.world.remove(b);
    const all = cars(session);
    const ramp = all.filter((c) => c.vehicle.route === IN || c.vehicle.route === OUT);
    const now = new Map(ramp.map((c) => [c.id, { ...c.position }]));
    // After the street filled at the teleport: nobody comes or goes in her sight.
    if (i > 30) {
      for (const [id, p] of now) if (!before.has(id) && inSight(session, p)) comesOrGoes.push(`${i} came at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
      for (const [id, p] of before) if (!now.has(id) && inSight(session, p)) comesOrGoes.push(`${i} went at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
    }
    for (const [id, life] of lives) {
      if (now.has(id)) continue;
      done.push(life);
      lives.delete(id);
    }
    for (const c of ramp) {
      if (onRampBox(c.position)) rampIds[c.vehicle.route === IN ? 0 : 1].add(c.id);
      if (fourth === null && rampIds[0].size + rampIds[1].size === 4) fourth = c.id;
      const life = lives.get(c.id) ?? { route: c.vehicle.route, seen: [] };
      life.seen.push({ ...c.position });
      lives.set(c.id, life);
      for (const o of all) if (o !== c && overlap(c, o)) into.push(`${i} ${c.id} into ${o.id} at ${c.position.x.toFixed(1)},${c.position.z.toFixed(1)}`);
      const onRamp = c.position.x > P1_RAMP.minX && c.position.x < P1_RAMP.maxX && c.position.z > P1_RAMP.top + 1 && c.position.z < P1_RAMP.foot - 1;
      if (onRamp && Math.abs(c.position.y - p1RampY(c.position.z)) > 0.01) offRamp.push(`${i} ${c.position.z.toFixed(1)}: ${c.position.y.toFixed(2)}`);
    }
    before = now;
    i++;
  };
  return {
    rampIds,
    came,
    went,
    lifes,
    /** Steps on till `enough` holds (the state, not the clock: ADR-0046), at most 70 s of the street. */
    until(enough: () => boolean) {
      while (i < 60 * 70 && !enough()) step();
    },
    /** What went wrong on the way so far: a car into another, off the ramp's surface, coming or going in her sight. */
    faults: () => ({ into, offRamp, comesOrGoes }),
    /** The last of the four onto the ramp off it again (gone or out of its trench). */
    fourthOff: () => {
      const last = fourth === null ? undefined : before.get(fourth);
      return fourth !== null && (last === undefined || !onRampBox(last));
    },
  };
};

let street: ReturnType<typeof watch> | undefined;
const drive = () => (street ??= watch());

describe("the cars in and out of Alchemia's P-1 (ADR-0074 §4, G-491)", () => {
  // The city's first build is the file's fixture, not the first drive's (ADR-0083, CI 6.12: 18.9 s on a shard at pace 1.26).
  beforeAll(buildCity, CITY_BUILD_MS);

  it("brings one from Bajkowskiego down the ramp into the south cabin, both of the route's cars onto the ramp, into no other car", () => {
    const d = drive();
    d.until(() => d.came().length > 0 && d.rampIds[0].size === 2);
    expect(d.faults()).toEqual({ into: [], offRamp: [], comesOrGoes: [] });
    expect(d.came().length).toBeGreaterThan(0);
    // Two cars a route (C7): both of each drive the ramp.
    expect(TRAFFIC_ROUTES[IN]!.vehicles).toBe(2);
    expect(d.rampIds[0].size).toBe(2);
  });

  it("brings one out of the north cabin south down Lubartowska, both of the route's cars up the ramp, into no other car", () => {
    const d = drive();
    // One in and one out all their way, both of each route's cars onto the ramp, and the last of them off it again.
    d.until(() => d.fourthOff() && d.came().length > 0 && d.went().length > 0);
    expect(d.faults()).toEqual({ into: [], offRamp: [], comesOrGoes: [] });
    expect(d.came().length).toBeGreaterThan(0);
    expect(d.lifes().filter((l) => l.route === OUT).flatMap((l) => l.seen.filter((p) => p.x > 434 && p.z > -14))).toEqual([]);
    expect(d.went().length).toBeGreaterThan(0);
    expect([TRAFFIC_ROUTES[IN]!.vehicles, TRAFFIC_ROUTES[OUT]!.vehicles]).toEqual([2, 2]);
    expect(d.rampIds.map((s) => s.size)).toEqual([2, 2]);
  });

  it("stops before Seki on the ramp's east lane, goes round her and on, never into her (G-492: the traffic's body)", () => {
    const session = start();
    const lane = (P1_RAMP.minX + P1_RAMP.walk) / 2 + 1.6;
    const at = { x: lane, z: P1_RAMP.top + 8 };
    teleport(session, at.x, at.z, Math.PI, 0, p1RampY(at.z));
    const r = session.sim.player()!.body!.radius;
    let stopped = false;
    /** The car that stopped before her, and has it got past her since (its tail behind her, or gone). */
    let stopper: number | null = null;
    let past = false;
    const inside: string[] = [];
    // G-1412: a car's body pushes hers out of its footprint every step, so `inside` holds even for one that drives
    // through her; standing still she is never pushed by one that gives her way, nor ever moved.
    const pushed: string[] = [];
    /** The stopper on the move nearer her than it goes by: 0.5 m round her beside it, its 0.1 m to move on with her ahead. */
    const close: string[] = [];
    for (let i = 0; i < 60 * 40 && !past; i++) {
      session.step(EMPTY_INPUT);
      const me = session.sim.player()!.position;
      if (Math.hypot(me.x - at.x, me.z - at.z) > 0.01) pushed.push(`${i}: ${me.x.toFixed(2)},${me.z.toFixed(2)}`);
      const ins = cars(session).filter((v) => v.vehicle.route === IN);
      // Waits for the state, not the clock (ADR-0046, G-1398): stopped before her, then round her and on.
      if (stopper !== null && !ins.some((c) => c.id === stopper)) past = true;
      for (const c of ins) {
        const [tx, tz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
        const [dx, dz] = [me.x - c.position.x, me.z - c.position.z];
        const [fwd, lat] = [dx * tx + dz * tz, dx * tz - dz * tx];
        if (Math.abs(fwd) < c.vehicle.half.l && Math.abs(lat) < c.vehicle.half.w) inside.push(`${i}: ${fwd.toFixed(2)},${lat.toFixed(2)}`);
        const room = Math.abs(lat) - c.vehicle.half.w - r;
        if (c.id === stopper && c.vehicle.v > 0 && fwd > -c.vehicle.half.l && room < (fwd < c.vehicle.half.l ? 0.4 : 0.05)) close.push(`${i}: ${fwd.toFixed(2)},${room.toFixed(2)}`);
        if (c.vehicle.v === 0 && fwd > 0 && fwd < c.vehicle.half.l + 3 && Math.abs(lat) < 1) {
          stopped = true;
          stopper ??= c.id;
        }
        if (c.id === stopper && fwd < -c.vehicle.half.l) past = true;
      }
    }
    expect({ inside, pushed, close }).toEqual({ inside: [], pushed: [], close: [] });
    expect(stopped).toBe(true);
    expect(past).toBe(true);
  });
});
