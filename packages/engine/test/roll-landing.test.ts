import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Quaternion, type TransformNode } from "../src/babylon";
import { startStagger, startSwing } from "../src/renderer/characters";
import { calmLeft } from "../src/renderer/clips/cut-blow";
import { ROLL_DISTANCE, ROLL_TIME, rollPathAt } from "../../sim/src/world/roll";
import { type Actor, type Told, WHOSE, bodyJumps } from "./body-jumps";

/*
 * A hard landing on the run rolls as the dodge does, no deeper in the ground and no faster (G-2303): taken for steps, it had
 * the head of a ganger 0.45 m under it, and the run's torso came over it upside down and threw the head aside by 0.34 m.
 * Nor does anything done in it throw them: the last of what was cut for it, still there upside down, went round the other
 * way and took the head 0.3 to 0.8 m in a frame.
 */

const jumps = bodyJumps();
beforeAll(jumps.open, 20_000);
afterAll(jumps.close);

const GRAVITY = 20;
/** The simulation's slow steps after a hard landing: how long (s) and how slow. */
const [SLOW, SLOWED] = [0.35, 0.4];
/** They begin in its step after the landing's, which a frame shows with it or, as a rule, after it (s). */
const STEP = 1 / 60;
interface Drop {
  readonly name: string;
  readonly speed: number;
  readonly fall: number;
  readonly slows?: boolean;
  readonly with?: Told;
  /** So long (s) the toes of one who comes down crouched touch first, rolling or not. */
  readonly toes?: number;
}
const DROPS: readonly Drop[] = [
  { name: "on the run", speed: 3.5, fall: 0.55, slows: true },
  { name: "sprinting", speed: 5, fall: 0.45, slows: true },
  { name: "from too low to slow her", speed: 5, fall: 0.45 },
  { name: "crouch held", speed: 3.5, fall: 0.55, slows: true, with: { crouch: 1 }, toes: 0.1 },
];

/** How fast it goes `t` seconds after it lands, slowed `after` seconds into it. */
const landed = ({ speed, slows }: Drop, t: number, after: number): number => (slows && t > after - 1e-6 && t < SLOW ? speed * SLOWED : speed);

/** One of them runs, falls and lands, its slow steps from `after` seconds on: the deepest joint, the most the hips or the head go in a frame past the landing's own, and the most the hips go up in one of the first 0.1 s (m). */
const land = (a: Actor, fps: number, drop: Drop, after: number, each?: () => void): { low: number; far: number; up: number } => {
  const { speed, fall, with: more } = drop;
  a.go(0.4, () => ({ speed }));
  a.go(fall, (t) => ({ speed, air: -GRAVITY * t, ...more }));
  let [low, far, up, hips] = [0, 0, 0, 0];
  for (let k = 0; k < Math.round(1.3 * fps); k++) {
    const gone = a.step({ speed: landed(drop, k / fps, after), ...more });
    if (k > 0) far = Math.max(far, gone);
    if (k > 0 && k / fps < 0.1) up = Math.max(up, a.hips().y - hips);
    hips = a.hips().y;
    if (k > 0) each?.();
    if (after === 0 || k / fps >= (drop.toes ?? 0)) low = Math.min(low, a.low());
  }
  return { low, far, up };
};
/** The most the head and the hips go in a frame (m), 60, 30 and 120 a second: of one slowed, and of one who runs on. */
const MOST = { seki: [[0.14, 0.27, 0.08], [0.165, 0.31, 0.09]], ganger: [[0.165, 0.31, 0.12], [0.205, 0.41, 0.12]], policeman: [[0.165, 0.31, 0.12], [0.205, 0.41, 0.12]] } as const;

/** What may be done in it, from `at` seconds on: let go of the run, crouched, turned back, struck or kicked, been hit, or two of them at once. */
interface Deed {
  readonly stands?: true;
  readonly crouch?: 1;
  readonly back?: true;
  readonly blow?: true;
  readonly kick?: true;
  readonly heavy?: true;
  readonly hit?: true;
}
const DEEDS: Readonly<Record<string, Deed>> = {
  "lets go": { stands: true },
  "lets go and crouches": { stands: true, crouch: 1 },
  "turns back": { back: true },
  strikes: { blow: true },
  "strikes and lets go": { blow: true, stands: true },
  "is hit": { hit: true },
  "is hit and lets go": { hit: true, stands: true },
};
/** Her jab (`items/catalog.ts`) and a hit's stagger (s). */
const JAB = { strike: 0, windup: 0.12, recovery: 0.22 };
const STAGGER = 0.35;
/** A blow on the sprint is a kick (`items/catalog.ts`): its windup is long, and it has the body but some frames into it. */
const KICK = { strike: 0, windup: 0.3, recovery: 0.65 };
/** Her heavy blow with the fists. */
const HEAVY = { strike: 0, windup: 0.45, recovery: 0.7 };
/** The most the head and the hips go in a frame then (m): she comes out of the roll into it. */
const KICKED = { 60: 0.26, 30: 0.42 } as const;
const KICKS: Readonly<Record<string, Deed>> = { kicks: { kick: true }, "kicks and lets go": { kick: true, stands: true } };
/** Seconds the simulation takes to have her down in her crouch. */
const DOWN = 0.22;
const AT = [0.03, 0.05, 0.07, 0.1];
/** The most the head and the hips go in a frame then (m), at 60 and 30 a second: no more than in a landing nothing is done in. A man's are further from the ground. */
const THROWN = { seki: { 60: 0.135, 30: 0.26 }, ganger: { 60: 0.155, 30: 0.3 }, policeman: { 60: 0.155, 30: 0.3 } } as const;

/** One of them lands on the run, slowed a step later, and does it: the deepest joint and the most the hips or the head go in a frame past the landing's own (m). */
const does = (a: Actor, fps: number, deed: Deed, at: number, each?: () => void): { low: number; far: number } => {
  const speed = deed.kick ? 5 : 3.5;
  if (deed.blow || deed.kick || deed.heavy) Object.assign(a.rig, { melee: true, aiming: true, fists: true });
  a.go(0.4, () => ({ speed }));
  a.go(0.55, (t) => ({ speed, air: -GRAVITY * t }));
  let [low, far, done] = [0, 0, false];
  for (let k = 0; k < fps; k++) {
    const t = k / fps;
    const now = t > at - 1e-6;
    if (now && !done) {
      if (deed.blow) startSwing(a.rig, JAB.strike, JAB.windup, JAB.recovery, { own: true });
      if (deed.kick) startSwing(a.rig, KICK.strike, KICK.windup, KICK.recovery, { own: true, move: "kick" });
      if (deed.heavy) startSwing(a.rig, HEAVY.strike, HEAVY.windup, HEAVY.recovery, { own: true, move: "heavy" });
      if (deed.hit) startStagger(a.rig, STAGGER);
      done = true;
    }
    const goes = now && deed.stands ? 0 : landed({ name: "", speed, fall: 0, slows: true }, t, STEP);
    if (now && deed.back) a.at.z -= (2 * goes) / fps;
    const gone = a.step({ speed: goes, ...(now && deed.crouch ? { crouch: Math.min(1, (t - at) / DOWN) } : {}) });
    if (k > 0) far = Math.max(far, gone);
    low = Math.min(low, a.low());
    each?.();
  }
  return { low, far };
};

/** When she may dodge out of it (s), only the player does: slowed by a hard landing once she is fast enough again, and from too low for that at once. */
const DODGES = [[true, [0.4, 0.5, 0.6, 0.67, 0.75, 0.88]], [false, [0.03, 0.1, 0.2, 0.3, 0.35, 0.38]]] as const;
/** The most the head and the hips go in a frame of it (m), at 60 and at 30 frames a second. */
const OVER = { seki: { 60: 0.14, 30: 0.265 }, ganger: THROWN.ganger, policeman: THROWN.policeman } as const;
/** One of them lands on the run, slowed or not, and dodges `at` seconds after it, as fast in every step as the simulation has her go: the deepest joint and the most the hips or the head go in a frame of the dodge (m). */
const dodges = (a: Actor, fps: number, at: number, slows: boolean): { low: number; far: number } => {
  const speed = 3.5;
  a.go(0.4, () => ({ speed }));
  a.go(0.55, (t) => ({ speed, air: -GRAVITY * t }));
  a.go(at, (t) => ({ speed: landed({ name: "", speed, fall: 0, slows }, t, STEP) }));
  let [low, far] = [0, 0];
  for (let k = 0; k < 1.1 * fps; k++) {
    const t = k / fps;
    const rolls = t < ROLL_TIME - 1e-6;
    const goes = ROLL_DISTANCE * (rollPathAt(t + STEP) - rollPathAt(t)) / STEP;
    far = Math.max(far, a.step(rolls ? { speed: goes, crouch: Math.min(1, t / 0.12), moves: { roll: t } } : { speed, crouch: Math.max(0, 1 - (t - ROLL_TIME) / DOWN) }));
    low = Math.min(low, a.low());
  }
  return { low, far };
};

describe("the roll of a hard landing (G-2303)", () => {
  it.each(WHOSE)("a %s with every bone shown: no joint in the ground, the head and the hips no faster than in a dodge", async (who) => {
    for (const [i, fps] of [60, 30].entries())
      for (const drop of DROPS.filter((d) => d.slows)) {
        const a = await jumps.actor(true, who, fps);
        const { low, far } = land(a, fps, drop, 0);
        expect(low, `${drop.name}, ${fps} frames a second`).toBeGreaterThan(-0.02);
        expect(far, `${drop.name}, ${fps} frames a second`).toBeLessThan([0.14, 0.29][i]!);
        a.leave();
      }
  });

  const slowed = WHOSE.flatMap((who) => [60, 30, 120].map((fps, i) => [who, fps, i] as const));
  it.each(slowed)("a %s, %i frames a second, slowed a step after it lands, or not at all, goes down from where it landed and does not stand up first", async (who, fps, i) => {
    for (const drop of DROPS)
      // Four steps late is the latest the roll still goes over into them, before its clip has all of the figure.
      for (const after of drop.slows && fps === 60 ? [STEP, 4 * STEP] : [STEP]) {
        const a = await jumps.actor(true, who, fps);
        const { low, far, up } = land(a, fps, drop, after);
        const told = `${drop.name}, slowed after ${after.toFixed(3)} s`;
        expect(up, told).toBeLessThan(drop.toes ? 0.12 : 0.06);
        expect(low, told).toBeGreaterThan(-0.02);
        expect(far, told).toBeLessThan(MOST[who][drop.slows ? 0 : 1][i]!);
        a.leave();
      }
  });

  it("landing as hard at a walk is no roll: nobody goes down to the ground for it, and the clip has the crouch of it", async () => {
    for (const who of WHOSE) {
      const a = await jumps.actor(true, who, 60);
      a.go(0.4, () => ({ speed: 1.5 }));
      a.go(0.55, (t) => ({ speed: 1.5, air: -GRAVITY * t }));
      let hips = 1;
      a.step({ speed: 1.5 });
      expect(a.rig.landing, `${who}: the crouch is its clip's`).toBe(0);
      a.go(1.3, () => {
        hips = Math.min(hips, a.hips().y);
        return { speed: 1.5 };
      });
      expect(hips, who).toBeGreaterThan(0.7);
      a.leave();
    }
  });

  it.each(WHOSE)("a %s as before them: the head is not in the ground, and it goes down no faster", async (who) => {
    for (const drop of DROPS) {
      const a = await jumps.actor(false, who, 60);
      let head = 1;
      const { far, up } = land(a, 60, drop, STEP, () => (head = Math.min(head, a.head().y)));
      expect(head, drop.name).toBeGreaterThan(0);
      expect(up, drop.name).toBeLessThan(drop.toes ? 0.12 : 0.06);
      expect(far, drop.name).toBeLessThan(MOST[who][drop.slows ? 0 : 1][0]);
      a.leave();
    }
  });

  it.each(WHOSE)("nor does a bone of a %s's legs, back or shoulders swing round in a frame", async (who) => {
    for (const [name, at, most] of [["lets go", 0.1, 25], ["is hit and lets go", 0.05, 25], ["is hit and lets go", 0.3, 28], ["strikes", 0.3, 40]] as const) {
      const a = await jumps.actor(true, who, 60);
      const bones = a.rig.root.getDescendants(false).filter((q): q is TransformNode => /J_Bip_(C_|._(Shoulder|Upper?Leg|LowerLeg|Foot))/.test(q.name));
      let [was, far] = [[] as Quaternion[], 0];
      does(a, 60, DEEDS[name]!, at, () => {
        const now = bones.map((b) => b.rotationQuaternion!.clone());
        // The first is the landing's own.
        for (const [i, q] of was.entries()) far = Math.max(far, (Math.acos(Math.min(1, Math.abs(Quaternion.Dot(q, now[i]!)))) * 360) / Math.PI);
        was = now;
      });
      expect(far, `${name} ${at} s after it lands (degrees)`).toBeLessThan(most);
      a.leave();
    }
  });

  it("a man hit in the middle of it goes over with his head just off the ground", async () => {
    const a = await jumps.actor(true, "ganger", 60);
    let head = 1;
    does(a, 60, DEEDS["is hit and lets go"]!, 0.3, () => (head = Math.min(head, a.head().y)));
    expect(head).toBeGreaterThan(0.015);
    expect(head).toBeLessThan(0.05);
    a.leave();
  });

  const cases = WHOSE.flatMap((who) => [true, false].flatMap((full) => ([60, 30] as const).flatMap((fps) => AT.map((at) => [who, full, fps, at] as const))));
  it.each(cases)("a %s, every bone shown %s, %i frames a second, does something else %s s after it lands: nothing throws the head or the hips", async (who, full, fps, at) => {
    for (const [name, deed] of Object.entries(DEEDS)) {
      const a = await jumps.actor(full, who, fps);
      const { low, far } = does(a, fps, deed, at);
      expect(far, name).toBeLessThan(THROWN[who][fps]);
      expect(low, name).toBeGreaterThan(-0.1);
      a.leave();
    }
  });

  it.each([60, 30] as const)("she kicks in it, %i frames a second: nothing throws her head or her hips", async (fps) => {
    for (const [name, deed] of Object.entries(KICKS)) for (const at of [0.15, 0.2, 0.25, 0.3, 0.35, 0.4]) {
      const a = await jumps.actor(true, "seki", fps);
      const { low, far } = does(a, fps, deed, at);
      expect(far, `${name} ${at} s after she lands`).toBeLessThan(KICKED[fps]);
      expect(low, `${name} ${at} s after she lands`).toBeGreaterThan(-0.16);
      a.leave();
    }
  });

  it.each([["kicks and lets go", 0.06], ["kicks and lets go", 0.1], ["kicks", 0.02], ["kicks", 0.08], ["kicks", 0.28]] as const)("she %s %f s after she lands: the kick takes the place of the roll, her hips not down after the boot that kicks", async (deed, at) => {
    const a = await jumps.actor(true, "seki", 60);
    expect(does(a, 60, KICKS[deed]!, at).far).toBeLessThan(0.13);
    a.leave();
  });

  it("a heavy blow as she goes down into it takes its place too", async () => {
    const a = await jumps.actor(true, "seki", 60);
    expect(does(a, 60, { heavy: true, stands: true }, 0.05).far).toBeLessThan(0.08);
    a.leave();
  });

  /** Falls with the heavy blow or the kick begun `before` seconds from the ground, lands and lets go of the run `stop` seconds after it: what it goes in the landing's own frame, the most after that, and the deepest joint (m). */
  const swingsDown = (a: Actor, fps: number, move: "heavy" | "kick", before: number, stop: number): { own: number; far: number; low: number } => {
    Object.assign(a.rig, { melee: true, aiming: true, fists: true });
    a.go(0.4, () => ({ speed: 3.5 }));
    a.go(0.55 - before, (t) => ({ speed: 3.5, air: -GRAVITY * t }));
    const { strike, windup, recovery } = move === "kick" ? KICK : HEAVY;
    startSwing(a.rig, strike, windup, recovery, { own: true, move });
    a.go(before, (t) => ({ speed: 3.5, air: -GRAVITY * (0.55 - before + t) }));
    let [own, far, low] = [0, 0, 0];
    for (let k = 0; k < fps; k++) {
      const t = k / fps;
      const gone = a.step({ speed: t > stop - 1e-6 ? 0 : landed({ name: "", speed: 3.5, fall: 0, slows: true }, t, STEP) });
      if (k > 0) far = Math.max(far, gone);
      else own = gone;
      low = Math.min(low, a.low());
    }
    return { own, far, low };
  };
  it.each((["heavy", "kick"] as const).flatMap((move) => ([60, 30] as const).flatMap((fps) => [0.03, 0.08, 0.18, 0.27].map((before) => [move, fps, before] as const))))("a %s begun in the fall, %i frames a second, %s s from the ground, takes the roll's place, whenever she lets go of the run", async (move, fps, before) => {
    for (const stop of [0.1, 0.2, 0.25, 0.35, Infinity]) {
      const a = await jumps.actor(true, "seki", fps);
      const { own, far, low } = swingsDown(a, fps, move, before, stop);
      expect(far, `lets go ${stop} s after`).toBeLessThan(move === "kick" ? KICKED[fps] : 0.18);
      expect(own, `lets go ${stop} s after: the landing's own frame`).toBeLessThan(0.3);
      expect(low, `lets go ${stop} s after`).toBeGreaterThan(-0.16);
      a.leave();
    }
  });

  it.each([[60, 0.18], [30, 0.3]] as const)("hit in the middle of such a kick, %i frames a second, she is not thrown back into the roll", async (fps, most) => {
    for (const at of [0.04, 0.09]) {
      const a = await jumps.actor(true, "seki", fps);
      let k = 0;
      const { far, low } = does(a, fps, KICKS.kicks!, at, () => void (++k === Math.round((at + 0.12) * fps) && startStagger(a.rig, STAGGER)));
      expect(far, `${at} s after she lands`).toBeLessThan(most);
      expect(low, `${at} s after she lands`).toBeGreaterThan(-0.05);
      a.leave();
    }
  });

  it.each([60, 30] as const)("such a kick and a heavy blow have all of her as they land, %i frames a second: the roll is gone by then", async (fps) => {
    for (const [deed, { windup }] of [[{ kick: true }, KICK], [{ heavy: true }, HEAVY]] as const) for (const at of [0.2, 0.3, 0.4]) {
      const a = await jumps.actor(true, "seki", fps);
      let left: number | null = null;
      does(a, fps, deed, at, () => {
        if (left === null && (a.rig.swing?.elapsed ?? 0) >= windup - 1e-6) left = calmLeft(a.rig);
      });
      expect(left, `${windup} s windup, ${at} s after she lands`).not.toBeNull();
      expect(left, `${windup} s windup, ${at} s after she lands`).toBeLessThan(0.1);
      a.leave();
    }
  });

  it.each([60, 30] as const)("her hips stay up as the boot of such a kick is off the ground, %i frames a second", async (fps) => {
    for (const at of [0.08, 0.15, 0.2]) {
      const a = await jumps.actor(true, "seki", fps);
      let lowest = Infinity;
      does(a, fps, KICKS.kicks!, at, () => {
        const t = a.rig.swing?.elapsed ?? 0;
        // Down again out of the kick's hop from 0.48 s, her knees give as in any kick at a sprint (G-2368).
        if (t > 0.2 && t < 0.48) lowest = Math.min(lowest, a.hips().y);
      });
      expect(lowest, `${at} s after she lands`).toBeGreaterThan(0.87);
      expect(lowest, `${at} s after she lands`).toBeLessThan(1.15);
      a.leave();
    }
  });

  const dodgers = WHOSE.flatMap((who) => [true, false].flatMap((full) => ([60, 30] as const).flatMap((fps) => DODGES.filter(([slows]) => slows || who === "seki").map(([slows, ats]) => [who, full, fps, slows, ats] as const))));
  it.each(dodgers)("a %s, every bone shown %s, %i frames a second, slowed %s, dodges out of it: the head and the hips go over into the dodge, and are down with it", async (who, full, fps, slows, ats) => {
    for (const at of ats) {
      const a = await jumps.actor(full, who, fps);
      const { low, far } = dodges(a, fps, at, slows);
      expect(far, `${at} s after it lands`).toBeLessThan(OVER[who][fps]);
      if (full) expect(low, `${at} s after it lands`).toBeGreaterThan(-0.05);
      a.leave();
    }
  });

  it("such a dodge is posed late in the middle and in time at its ends, and the next one in time all through", async () => {
    const a = await jumps.actor(true, "seki", 60);
    dodges(a, 60, 0.5, true);
    const late = (t: number): number => {
      a.step({ speed: 3.3, crouch: 1, moves: { roll: t } });
      return t - a.rig.roll!;
    };
    expect(late(0.45)).toBeCloseTo(0);
    a.step({ speed: 3.5 });
    a.go(0.55, (t) => ({ speed: 3.5, air: -GRAVITY * t }));
    a.go(0.5, () => ({ speed: 3.5 }));
    expect(late(0)).toBeCloseTo(0);
    expect(late(0.45)).toBeGreaterThan(0.09);
    expect(late(0.88)).toBeLessThan(0.01);
    a.leave();
  });
});
