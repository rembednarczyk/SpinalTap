import { type Vector3 } from "../src/babylon";
import { describe, expect, it } from "vitest";
import type { CharacterRig } from "../src/renderer/characters";
import { type Swing, startSwing } from "../src/renderer/characters";
import { readyIn } from "../src/renderer/clips/cut-blow";
import { DT, type Figure, type Held, type Went, figure, furthest, jointsAtHome, shoes, went } from "./stance-rig";

/*
 * Into a blow and out of it (G-2071): the head and the legs go no faster than 15 cm a frame, the weapon goes at the
 * blow's own speed, and the blow lands in its own pose, whatever the figure did as it began or did meanwhile.
 */

const JUMP = 0.15;
interface Blow {
  readonly who: "man" | "seki";
  readonly held: Held;
  readonly blade?: boolean;
  readonly strike: number;
  readonly windup: number;
  readonly recovery: number;
  readonly move?: "heavy" | "kick";
}
/** The game's own (`items/catalog.ts`). */
const BLOWS = {
  "baton 1": { who: "seki", held: "baton", strike: 0, windup: 0.16, recovery: 0.3 },
  "baton 2": { who: "seki", held: "baton", strike: 1, windup: 0.14, recovery: 0.3 },
  "baton 3": { who: "seki", held: "baton", strike: 2, windup: 0.24, recovery: 0.5 },
  "blade 1": { who: "seki", held: "baton", blade: true, strike: 0, windup: 0.15, recovery: 0.32 },
  "blade 2": { who: "seki", held: "baton", blade: true, strike: 1, windup: 0.15, recovery: 0.34 },
  "blade 3": { who: "seki", held: "baton", blade: true, strike: 2, windup: 0.26, recovery: 0.55 },
  "a brawler's baton": { who: "man", held: "baton", strike: 0, windup: 0.5, recovery: 0.3 },
  "her jab": { who: "seki", held: "fists", strike: 0, windup: 0.12, recovery: 0.22 },
  "her hook": { who: "seki", held: "fists", strike: 2, windup: 0.3, recovery: 0.45 },
  "her kick": { who: "seki", held: "fists", strike: 0, windup: 0.3, recovery: 0.65, move: "kick" },
  "her heavy blow": { who: "seki", held: "fists", strike: 2, windup: 0.45, recovery: 0.7, move: "heavy" },
  "a brawler's fist": { who: "man", held: "fists", strike: 0, windup: 0.45, recovery: 0.22 },
  "a gunner's fist": { who: "man", held: "pistol", strike: 0, windup: 0.45, recovery: 0.22 },
} as const satisfies Record<string, Blow>;
type Name = keyof typeof BLOWS;
const NAMES = Object.keys(BLOWS) as Name[];
const WEAPONS = NAMES.filter((n) => BLOWS[n].held === "baton");
const UNARMED = NAMES.filter((n) => BLOWS[n].held !== "baton");
const HERS = NAMES.filter((n) => BLOWS[n].who === "seki");
const PHASES = [0, 10, 20, 30];
/** A run's stride, both feet and both times it flies, frame by frame. */
const STRIDE = 42;
/** The furthest a leg goes in a frame of a blow begun at a stop (m), where it is not `JUMP`: her jab is thrown in 0.12 s, the second of a baton's blows steps into it, and a brawler has a foot on the ground at once (`npc-blows.test.ts`). */
const LEGS: Partial<Record<Name, number>> = { "her jab": 0.245, "her hook": 0.23, "her kick": 0.23, "baton 2": 0.182, "a brawler's baton": 0.193, "a brawler's fist": 0.193, "a gunner's fist": 0.193 };
/** The second cut's own turn of the head (m a frame). */
const HEADS: Partial<Record<Name, number>> = { "blade 2": 0.162 };

const begin = (r: CharacterRig, { who, strike, windup, recovery, ...b }: Blow): void => startSwing(r, strike, windup, recovery, { own: who === "seki", ...(b.move ? { move: b.move } : {}) });
/** The figure on its way at `came` m/s for a second and `more` frames; `blow` at a stop. */
const ready = (name: Name, came: number, more = 0): Figure => {
  const b: Blow = BLOWS[name];
  const f = figure(b.who, 0, b.held, 0.5);
  f.rig.blade = !!b.blade;
  for (let k = 0; k < 50 + more; k++) f.frame(came);
  return f;
};
/** Frames till the blow lands. */
const landing = (name: Name): number => Math.ceil(BLOWS[name].windup / DT - 1e-6);
/** Its own first turn of the head, thrown standing, is that fast (m a frame). */
const THIRD = 0.17;
const smoothly = (f: Figure, at: string, legs = JUMP, head = JUMP) => (k: number, w: Went): void => {
  expect(w.head, `the head, ${at}, frame ${k}`).toBeLessThan(head);
  expect(w.legs, `a leg, ${at}, frame ${k}`).toBeLessThan(legs);
  // Her heavy blow's clip has its own way down, 9 cm into the ground out of a run, as before.
  if (!f.rig.swing?.move) expect(Math.min(...shoes(f.rig)), `the foot, ${at}, frame ${k}`).toBeGreaterThan(-0.015);
};

describe("a blow begins and ends (G-2071)", () => {
  it.each(NAMES)("%s: the head and the legs jump neither from a stand nor thrown on the run", (name) => {
    for (const [came, goes] of [[0, 0], [5, 5]] as const)
      for (const phase of came > 0 ? PHASES : [0]) {
        const f = ready(name, came, phase);
        begin(f.rig, BLOWS[name]);
        // A run's own stride, and her fists' own step, are as fast.
        went(f, 50, () => f.frame(goes), smoothly(f, `${came} to ${goes} m/s, phase ${phase}`, came > 0 ? 0.26 : 0.151, BLOWS[name].strike === 2 ? THIRD : JUMP));
      }
  });

  it.each(NAMES)("%s: nor stopped for it, anywhere in a run's stride: over its flight the figure falls to the ground, and is on it by the second frame", (name) => {
    // Her weapons' short windups step the feet past each other, off the ground.
    const steps = WEAPONS.includes(name) && BLOWS[name].who === "seki";
    for (let phase = 0; phase < STRIDE; phase++) {
      const f = ready(name, 5, phase);
      begin(f.rig, BLOWS[name]);
      went(f, landing(name) + 4, () => f.frame(0), (k, w) => {
        smoothly(f, `stopped, phase ${phase}`, LEGS[name] ?? 0.154, HEADS[name] ?? JUMP)(k, w);
        if (k === 1 && !steps) expect(Math.min(...shoes(f.rig)), `the foot, phase ${phase}`).toBeLessThan(0.012);
      });
      f.rig.root.dispose();
    }
  });

  it.each(NAMES)("%s: lands in its own pose, stopped for it or not", (name) => {
    const pose = (came: number, more: number): Vector3[] => {
      const f = ready(name, came, more);
      // Stopped a moment before: the stand's own feet and stance are there as the blow lands.
      for (let k = 0; k < 4; k++) f.frame(0);
      begin(f.rig, BLOWS[name]);
      for (let k = 0; k < landing(name); k++) f.frame(0);
      return jointsAtHome(f.rig);
    };
    for (const more of PHASES) {
      const [now, stood] = [pose(5, more), pose(0, more)];
      // The hand that strikes, all of it; the feet step into it.
      expect(furthest(now.slice(9, 11), stood.slice(9, 11)), `phase ${more}`).toBeLessThan(0.02);
    }
  });

  it("her jab from a stand has no time to go over in: she steps into it in its first frame", () => {
    const f = ready("her jab", 0);
    begin(f.rig, BLOWS["her jab"]);
    expect(went(f, 1, () => f.frame())[0]!.legs).toBeGreaterThan(0.04);
  });

  it("all of it is the blow's by the last fifth of a second of a long windup, by 95% of a short one", () => {
    const at = (windup: number, quick: boolean): number => readyIn({ strike: 0, windup, recovery: 0.3, elapsed: 0 }, quick);
    expect(at(0.5, false)).toBeCloseTo(0.3, 6);
    expect(at(0.45, false)).toBeCloseTo(0.25, 6);
    // Nor longer than three quarters of it, nor sooner than any pose gives way.
    expect(at(1.2, false)).toBeCloseTo(0.9, 6);
    expect(at(0.26, false)).toBeCloseTo(0.1, 6);
    expect(at(0.12, false)).toBeCloseTo(0.09, 6);
    expect(at(0.16, true)).toBeCloseTo(0.152, 6);
  });

  it("only her own kick from the ground takes three quarters of its windup: an NPC's and one in the air are the blow's as soon as any (G-2368)", () => {
    const at = (windup: number, how: Partial<Swing>): number => readyIn({ strike: 0, windup, recovery: 0.65, elapsed: 0, ...how }, false);
    expect(at(0.3, { move: "kick", own: true })).toBeCloseTo(0.225, 6);
    expect(at(0.3, { move: "kick", own: true, air: true })).toBeCloseTo(0.1, 6);
    expect(at(0.45, { move: "kick", own: false })).toBeCloseTo(0.25, 6);
    expect(at(0.45, { move: "kick" })).toBeCloseTo(0.25, 6);
    expect(at(0.45, { own: true })).toBeCloseTo(0.25, 6);
  });

  it.each(["a brawler's baton", "a brawler's fist", "a gunner's fist"] as const)("%s: a windup longer than a quarter of a second leaves the arms time: no faster than 15 cm a frame into it", (name) => {
    for (const came of [0, 5])
      for (const phase of [0, 14]) {
        const f = ready(name, came, phase);
        begin(f.rig, BLOWS[name]);
        for (const [k, w] of went(f, 8, () => f.frame(came)).entries()) expect(w.arms, `${came} m/s, phase ${phase}, frame ${k}`).toBeLessThan(0.155);
      }
  });

  it("the arms go at the blow's own speed till 0.06 s after it lands, and come back no faster than 15 cm a frame", () => {
    for (const name of WEAPONS) {
      const f = ready(name, 0);
      begin(f.rig, BLOWS[name]);
      const arms = went(f, 80, () => f.frame()).map((w) => w.arms);
      const lands = landing(name);
      if (BLOWS[name].who === "seki") expect(Math.max(...arms.slice(0, lands)), name).toBeGreaterThan(0.2);
      expect(Math.max(...arms.slice(lands + 4)), name).toBeLessThan(JUMP);
    }
  });
});

describe("a short blow that lands on the other foot ahead (G-2071)", () => {
  it.each(["baton 2", "blade 2"] as const)("%s: both feet step past each other, off the ground, and the weapon is drawn back meanwhile", (name) => {
    const f = ready(name, 0);
    const start = jointsAtHome(f.rig).slice(11).map((p) => p.z);
    begin(f.rig, BLOWS[name]);
    const high = [0, 0];
    const flat = jointsAtHome(f.rig).slice(11).map((p) => p.y);
    let back = 0;
    const from = jointsAtHome(f.rig)[10]!;
    went(f, landing(name), () => f.frame(), () => {
      const now = jointsAtHome(f.rig);
      for (const side of [0, 1] as const) high[side] = Math.max(high[side]!, now[11 + side]!.y - flat[side]!);
      back = Math.max(back, Math.hypot(now[10]!.x - from.x, now[10]!.z - from.z));
    });
    const end = jointsAtHome(f.rig).slice(11).map((p) => p.z);
    expect((start[0]! - start[1]!) * (end[0]! - end[1]!)).toBeLessThan(0);
    for (const side of [0, 1] as const) expect(high[side], `foot ${side}`).toBeGreaterThan(0.02);
    expect(back).toBeGreaterThan(0.25);
  });
});

describe("a blow that lands on the foot that is ahead already (G-2071)", () => {
  it.each(["baton 1", "blade 1"] as const)("%s: no step through: the foot behind goes with the blow from the start", (name) => {
    const f = ready(name, 0);
    begin(f.rig, BLOWS[name]);
    const behind = went(f, 5, () => f.frame()).reduce((sum, w) => sum + w.ankles[1], 0);
    expect(behind).toBeGreaterThan(0.1);
  });
});

describe("a blow thrown crouched (G-2071)", () => {
  /** The figure crouched, on its way at `came` m/s for some 50 frames; `blow` begun. */
  const crouched = (name: Name, came: number, more: number): Figure => {
    const f = figure(BLOWS[name].who, 0, BLOWS[name].held, 0.3, 1);
    f.rig.blade = "blade" in BLOWS[name];
    for (let k = 0; k < 48 + more; k++) f.frame(came);
    begin(f.rig, BLOWS[name]);
    return f;
  };

  it.each(["baton 2", "blade 2"] as const)("%s: down on the knee there is no step through to the other foot", (name) => {
    for (const more of [0, 20]) {
      const f = crouched(name, 0, more);
      for (const [k, w] of went(f, 14, () => f.frame()).entries()) expect(w.legs, `phase ${more}, frame ${k}`).toBeLessThan(0.135);
    }
  });

  /** Where it is not 15.5 cm a frame: a short windup has 60 cm to go from the walk to the knee, and the kick's foot comes up from there. */
  const LOW: Partial<Record<Name, number>> = { "baton 2": 0.26, "her jab": 0.235, "her hook": 0.245, "her kick": 0.48 };
  it.each(HERS)("%s: stopped for it out of a crouched walk her legs and her head go over, on the ground all along but in a kick", (name) => {
    for (let phase = 0; phase < STRIDE; phase += 3) {
      const f = crouched(name, 1.75, phase);
      went(f, landing(name) + 6, () => f.frame(0), (k, w) => {
        smoothly(f, `crouched, phase ${phase}`, LOW[name] ?? 0.155, name === "blade 1" ? 0.18 : JUMP)(k, w);
        // But her kick: it pushes off the ground (the user's choice, G-2368), and the game begins none while she holds the crouch.
        if (name !== "her kick") expect(Math.min(...shoes(f.rig)), `the foot, phase ${phase}, frame ${k}`).toBeLessThan(0.012);
      });
      f.rig.root.dispose();
    }
  });
});

describe("the arms of a blow stepped into (G-2071)", () => {
  it.each([["baton 2", 0.2, 0.28], ["blade 2", 0.4, 0.48]] as const)("%s: they wind up ahead of the legs, but not in a frame", (name, least, most) => {
    for (const more of [0, 20]) {
      const f = ready(name, 0, more);
      begin(f.rig, BLOWS[name]);
      const third = went(f, 3, () => f.frame())[2]!.arms;
      expect(third, `phase ${more}`).toBeGreaterThan(least);
      expect(third, `phase ${more}`).toBeLessThan(most);
    }
  });
});

describe("stopped or off in the middle of a weapon's swing (G-2071)", () => {
  it.each(WEAPONS)("%s: no leg and no head jumps, whenever she stops", (name) => {
    for (const [came, goes] of [[5, 0], [0, 5]] as const)
      for (const at of [1, 3, 6, 10, 14, 20, 28])
        for (const phase of came > 0 ? [0, 15] : [0]) {
          const f = ready(name, came, phase);
          begin(f.rig, BLOWS[name]);
          for (let k = 0; k < at; k++) f.frame(came);
          went(f, 25, () => f.frame(goes), smoothly(f, `${came} to ${goes} m/s after ${at} frames, phase ${phase}`, came > 0 ? JUMP : 0.215));
        }
  });

  it.each(UNARMED)("%s: bare hands have no weapon to swing on: no arm jumps either", (name) => {
    for (const at of [2, 5, 9, 14, 22])
      for (const phase of PHASES) {
        const f = ready(name, 5, phase);
        begin(f.rig, BLOWS[name]);
        for (let k = 0; k < at; k++) f.frame(5);
        went(f, 25, () => f.frame(0), (k, w) => {
          smoothly(f, `stopped after ${at} frames, phase ${phase}`)(k, w);
          expect(w.arms, `an arm, stopped after ${at} frames, phase ${phase}, frame ${k}`).toBeLessThan(0.165);
        });
      }
  });

  it.each(["baton 1", "blade 1"] as const)("%s: at its end on the run only the arms come back slower: the legs run on", (name) => {
    for (const phase of [0, 15]) {
      const f = ready(name, 5, phase);
      begin(f.rig, BLOWS[name]);
      for (let k = 0; k * DT < BLOWS[name].windup + 0.06; k++) f.frame(5);
      for (const [k, w] of went(f, 12, () => f.frame(5)).entries()) expect(w.ankles[0] + w.ankles[1], `phase ${phase}, frame ${k}`).toBeGreaterThan(0.05);
    }
  });

  it.each(WEAPONS)("%s: it lands with the weapon as far round as thrown standing or on the run", (name) => {
    const lands = landing(name);
    /** How far ahead the hand with the weapon is as the blow lands, the figure stopped `at` frames into it. */
    const ahead = (came: number, at: number, phase: number): number => {
      const f = ready(name, came, phase);
      begin(f.rig, BLOWS[name]);
      for (let k = 0; k < lands; k++) f.frame(k < at ? came : 0);
      return jointsAtHome(f.rig)[10]!.z;
    };
    for (const phase of [0, 15]) {
      const least = Math.min(ahead(0, 0, phase), ahead(5, lands, phase));
      for (const at of [1, 3, 6, 10]) if (at < lands) expect(ahead(5, at, phase), `stopped after ${at} frames, phase ${phase}`).toBeGreaterThan(least - 0.16);
    }
  });

  it("till 0.06 s after it lands the foot on the ground stays there and the other steps down; later both go with the pose", () => {
    /** How far the foot that goes the less went in the first three frames of a stop `after` the blow landed (s). */
    const stays = (name: Name, after: number, phase: number): number => {
      const f = ready(name, 5, phase);
      begin(f.rig, BLOWS[name]);
      for (let k = 1; k * DT < BLOWS[name].windup + after; k++) f.frame(5);
      const steps = went(f, 3, () => f.frame(0));
      return Math.min(...([0, 1] as const).map((side) => Math.max(...steps.map((w) => w.ankles[side]))));
    };
    for (const [name, phase] of [["baton 1", 0], ["baton 1", 20], ["blade 3", 0], ["blade 3", 20]] as const) {
      expect(stays(name, 0.045, phase), `${name}, phase ${phase}`).toBeLessThan(0.02);
      expect(stays(name, 0.075, phase), `${name}, phase ${phase}`).toBeGreaterThan(0.05);
    }
  });
});
