import { describe, expect, it } from "vitest";
import { shapeStick } from "../src/input/keymap";
import { startStagger, startSwing } from "../src/renderer/characters";
import { stopsNow } from "../src/renderer/clips/cut-blow";
import { DT, type Figure, type Held, figure, shoes, tilt, went } from "./stance-rig";

/*
 * The simulation stops a figure and changes its gait in one step, and the pose went with it in a frame: an ankle
 * 38 to 70 cm at a stop from a run (G-2070). It comes to its stand in steps, and a sprint's lean goes slowly.
 */

/** The furthest a joint may go in a second (m): 15 cm a frame at 60 frames. */
const FASTEST = 9;
const WHO = [["man", 0], ["man", 1], ["man", 2], ["man", 3], ["man", 4], ["seki", 0], ["seki", 1]] as const;
type Who = (typeof WHO)[number];
/** A run's stride takes some 40 frames: the stops are spread over one. */
const PHASES = [0, 9, 18, 27];

/** `who` on the way at `speed` for a second and `more` frames, the ground going by under it. */
const moving = ([who, idle]: Who, held: Held, speed: number, more = 0, dt = DT): Figure & { readonly go: (speed: number) => void } => {
  const f = figure(who, idle, held, 0.3, 0, dt);
  const go = (v: number): void => {
    f.rig.root.position.z += v * dt;
    f.frame(v);
  };
  for (let k = 0; k < Math.round(1 / dt) + more; k++) go(speed);
  return { ...f, go };
};

describe("stopped from any gait (G-2070)", () => {
  it.each(["nothing", "pistol", "fists", "baton"] as const)("%s: no joint jumps, no foot goes into the ground, and the figure stands within half a second", (held) => {
    for (const who of WHO)
      for (const speed of [1.6, 3.4, 5, 6.6])
        for (const phase of PHASES.slice(0, who[0] === "seki" ? 4 : 2)) {
          const f = moving(who, held, speed, phase + who[1] * 5);
          const when = `${who.join(" ")} from ${speed} m/s, phase ${phase}`;
          went(f, 34, () => f.go(0), (k, w) => {
            const at = `${when}, frame ${k}`;
            expect(Math.max(w.head, w.arms, w.legs), at).toBeLessThan(FASTEST * DT);
            expect(Math.min(...shoes(f.rig)), at).toBeGreaterThan(-0.01);
            if (k > 28) {
              expect(Math.max(w.head, w.legs), at).toBeLessThan(0.02);
              expect(Math.max(...shoes(f.rig)), at).toBeLessThan(0.02);
            }
          });
        }
  });

  it("slowed down a little every frame, no joint jumps either", () => {
    for (const speed of [3.4, 5, 6.6])
      for (const phase of PHASES)
        for (const by of [0.3, 0.5]) {
          const f = moving(WHO[0], "nothing", speed, phase);
          let v = speed;
          for (const [k, w] of went(f, 40, () => f.go((v = Math.max(0, v - by)))).entries()) expect(Math.max(w.head, w.arms, w.legs), `from ${speed} m/s, ${by} less every frame, phase ${phase}, frame ${k}`).toBeLessThan(FASTEST * DT);
        }
  });

  it("stopped as he walks crouched he goes down on his knee at once: in steps his hips came up 10 cm and a foot hung over the ground", () => {
    for (const held of ["nothing", "fists", "pistol"] as const) {
      const f = figure("man", 0, held, 0.3, 1);
      for (let k = 0; k < 60; k++) f.frame(1.6);
      for (let k = 0; k < 11; k++) f.frame(0);
      expect(Math.max(...shoes(f.rig)), held).toBeLessThan(0.02);
    }
  });

  it.each(["fists", "baton"] as const)("%s: a foot that is down stays where it is: the fight stance is there at once, not eased in under it", (held) => {
    for (const who of [WHO[0], WHO[5]])
      for (const phase of [20, 30]) {
        const f = moving(who, held, 5, phase);
        const slid = [0, 0];
        let was = shoes(f.rig);
        went(f, 14, () => f.frame(0), (_, w) => {
          const now = shoes(f.rig);
          for (const side of [0, 1] as const) if (Math.max(was[side], now[side]) < 0.003) slid[side]! += w.ankles[side];
          was = now;
        });
        expect(Math.max(...slid), `${who.join(" ")}, phase ${phase}`).toBeLessThan(0.06);
      }
  });

  it("30 frames a second: no joint goes further in as long", () => {
    for (const who of [WHO[0], WHO[5]])
      for (const speed of [3.4, 5, 6.6])
        for (const phase of [0, 5, 10, 15]) {
          const f = moving(who, "nothing", speed, phase, 2 * DT);
          went(f, 15, () => f.go(0), (k, w) => {
            expect(Math.max(w.head, w.arms, w.legs), `${who.join(" ")} from ${speed} m/s, phase ${phase}, frame ${k}`).toBeLessThan(FASTEST * 2 * DT);
            if (k > 10) expect(Math.max(w.head, w.legs)).toBeLessThan(0.02);
          });
        }
  });

  it("either foot in the air comes down first, the other stays where it is till then", () => {
    const first = new Set<number>();
    for (const phase of [0, 5, 10, 15, 20, 25, 30, 35]) {
      const f = moving(WHO[0], "nothing", 5, phase);
      const steps = went(f, 30, () => f.go(0));
      const up = steps[0]!.ankles[0] > steps[0]!.ankles[1] ? 0 : 1;
      first.add(up);
      const lands = steps.findIndex((w) => w.ankles[up] < 0.03);
      expect(lands, `phase ${phase}`).toBeGreaterThan(2);
      expect(lands, `phase ${phase}`).toBeLessThan(9);
      for (const w of steps.slice(0, Math.max(1, lands - 2))) expect(w.ankles[up === 0 ? 1 : 0], `phase ${phase}`).toBeLessThan(0.05);
    }
    expect(first.size).toBe(2);
  });

  it("the torso takes 0.3 s over it, half of it in half the time", () => {
    const f = moving(WHO[0], "nothing", 6.6);
    const from = tilt(f.rig);
    const lean: number[] = [];
    went(f, 24, () => f.go(0), () => lean.push(f.rig.body.position.z));
    expect(from).toBeGreaterThan(10);
    const share = (k: number): number => (lean[k]! - lean[0]!) / (lean[19]! - lean[0]!);
    expect(share(8), `${lean.map((v) => v.toFixed(3)).join(" ")}`).toBeGreaterThan(0.35);
    expect(share(8)).toBeLessThan(0.65);
    expect(share(13)).toBeLessThan(0.97);
    expect(share(17)).toBeGreaterThan(0.95);
  });
});

/** The speeds of a gamepad's stick let go from `top` m/s to `rest` in `frames` frames, as the simulation takes them: the stick's travel times the gait's. */
const letGo = (top: number, frames: number, rest = 0): number[] => Array.from({ length: frames }, (_, k) => Math.max(rest, shapeStick(0, 1 - (k + 1) / frames, 0.12).y * top));
/** Her sprint's speed and her run's, and in how many frames the stick goes. */
const LET_GO = [["sprint", 5.95, 4], ["sprint", 5.95, 8], ["run", 3.5, 3], ["run", 3.5, 5]] as const;

describe("a gamepad's stick let go over a few frames (G-2070)", () => {
  it.each(LET_GO)("%s (%s m/s) in %s frames, anywhere in the stride: no ankle and no head jumps, and the figure stands within half a second", (_, top, frames) => {
    const speeds = letGo(top, frames);
    for (const who of [WHO[5], WHO[0]])
      for (let phase = 0; phase < 42; phase++) {
        const f = moving(who, "nothing", top, phase);
        went(f, frames + 32, (k) => f.go(speeds[k] ?? 0), (k, w) => {
          const at = `${who.join(" ")}, phase ${phase}, frame ${k}`;
          expect(Math.max(w.head, w.legs), at).toBeLessThan(FASTEST * DT);
          if (k > frames + 26) expect(Math.max(w.head, w.legs), at).toBeLessThan(0.02);
        });
        f.rig.root.dispose();
      }
  });

  it.each(["fists", "baton"] as const)("%s: a foot that is down stays where it is, as stopped at once: the stance is there from the first step on", (held) => {
    for (const [, top, frames] of LET_GO)
      for (const phase of [6, 15, 24, 33]) {
        const speeds = letGo(top, frames);
        const f = moving(WHO[5], held, top, phase);
        const slid = [0, 0];
        let was = shoes(f.rig);
        went(f, frames + 20, (k) => f.go(speeds[k] ?? 0), (k, w) => {
          const now = shoes(f.rig);
          for (const side of [0, 1] as const) if ((speeds[k] ?? 0) === 0 && Math.max(was[side], now[side]) < 0.003) slid[side]! += w.ankles[side];
          was = now;
        });
        expect(Math.max(...slid), `from ${top} m/s in ${frames} frames, phase ${phase}`).toBeLessThan(0.2);
      }
  });

  it.each([["fists", 7, 4], ["fists", 7, 8], ["fists", 12, 4], ["fists", 12, 8], ["baton", 7, 4], ["baton", 7, 8], ["baton", 12, 4], ["baton", 12, 8]] as const)("%s: let go from a run and pushed again %s frames later, in %s frames, no knee and no head jumps", (held, rest, frames) => {
    const again = Array.from({ length: frames }, (_, k) => shapeStick(0, (k + 1) / frames, 0.12).y * 3.5);
    const speeds = [...letGo(3.5, 4), ...Array<number>(rest).fill(0), ...again];
    for (let phase = 0; phase < 42; phase++) {
      const f = moving(WHO[5 + (phase % 2)]!, held, 3.5, phase);
      went(f, speeds.length + 10, (k) => f.go(speeds[k] ?? 3.5), (k, w) => expect(Math.max(w.head, w.legs), `phase ${phase}, frame ${k}`).toBeLessThan(FASTEST * DT));
      f.rig.root.dispose();
    }
  });

  it.each([["fists", "held", 5], ["fists", "held", 12], ["baton", "held", 5], ["baton", "held", 12], ["fists", "touched", 12], ["baton", "touched", 12]] as const)("%s: let go from a run and barely %s %s frames later no knee and no head jumps", (held, how, rest) => {
    const barely = how === "held" ? [0.4, ...Array<number>(20).fill(0.8)] : [0.3, 0.6, 0.3, ...Array<number>(18).fill(0)];
    const speeds = [...letGo(3.5, 4), ...Array<number>(rest).fill(0), ...barely];
    for (let phase = 0; phase < 42; phase++) {
      const f = moving(WHO[5 + (phase % 2)]!, held, 3.5, phase);
      went(f, speeds.length, (k) => f.go(speeds[k]!), (k, w) => expect(Math.max(w.head, w.legs), `phase ${phase}, frame ${k}`).toBeLessThan(FASTEST * DT));
      f.rig.root.dispose();
    }
  });

  it.each(LET_GO)("%s (%s m/s) in %s frames to a walk, the stick held on: no step to a stand", (_, top, frames) => {
    for (const rest of [1, 1.4])
      for (const phase of PHASES) {
        const speeds = letGo(top, frames, rest);
        const f = moving(WHO[5], "nothing", top, phase);
        let stops = false;
        went(f, frames + 20, (k) => {
          stops ||= stopsNow(f.rig, speeds[k] ?? rest, 1, false);
          f.go(speeds[k] ?? rest);
        }, (k, w) => expect(Math.max(w.head, w.legs), `to ${rest} m/s, phase ${phase}, frame ${k}`).toBeLessThan(FASTEST * DT));
        expect(stops, `to ${rest} m/s, phase ${phase}`).toBe(false);
      }
  });

  it("slowed to a walk in three frames the legs go on: held back for every bit of it they went a quarter less", () => {
    const ways: number[] = [];
    for (let phase = 0; phase < 42; phase += 3) {
      const f = moving(WHO[5], "nothing", 3.5, phase);
      ways.push(...went(f, 3, (k) => f.go(letGo(3.5, 3, 1.6)[k]!)).flatMap((w) => w.ankles));
      f.rig.root.dispose();
    }
    expect(ways.reduce((sum, d) => sum + d, 0) / ways.length).toBeGreaterThan(0.038);
  });

  it.each(["nothing", "baton"] as const)("%s: slowed to a walk in five frames her head goes on evenly: what is laid over the run starts anew from where she was shown", (held) => {
    for (let phase = 0; phase < 42; phase++) {
      const f = moving(WHO[5], held, 3.5, phase);
      went(f, 25, (k) => f.go(letGo(3.5, 5, 1.6)[k] ?? 1.6), (k, w) => expect(w.head, `phase ${phase}, frame ${k}`).toBeLessThan(0.012));
      f.rig.root.dispose();
    }
  });

  it("the stop is what takes it below 0.9 m/s, and its steps are one till she stands", () => {
    /** Whether she is stopped, now at `now` m/s, slowed so far by less than a gait a frame. */
    const stops = (now: number): boolean => {
      const f = moving(WHO[5], "nothing", 5.95, 9);
      for (const v of letGo(5.95, 8).slice(0, 6)) f.go(v);
      return stopsNow(f.rig, now, 1, false);
    };
    expect(stops(0.85)).toBe(true);
    expect(stops(0.92)).toBe(false);
    const f = moving(WHO[5], "nothing", 5, 9);
    f.go(0);
    f.go(0);
    expect(stopsNow(f.rig, 0, 1, false)).toBe(true);
    // Off again she is in them no more, however slowly she goes.
    expect(stopsNow(f.rig, 0.0008, 1, false)).toBe(true);
    expect(stopsNow(f.rig, 0.002, 1, false)).toBe(false);
    f.go(0.0008);
    expect(stopsNow(f.rig, 0.0008, 1, false)).toBe(true);
    f.go(0.0028);
    expect(stopsNow(f.rig, 0.0028, 1, false)).toBe(false);
    expect(stopsNow(f.rig, 0, 1, false)).toBe(false);
    for (let k = 0; k < 40; k++) f.go(0);
    expect(stopsNow(f.rig, 0, 1, false)).toBe(false);
  });
});

describe("another gait while the last change is still going on (G-2070)", () => {
  it("off again four frames after a stop, the head goes on from where it is", () => {
    for (const phase of [0, 6, 12, 18, 24, 30]) {
      const f = moving(WHO[0], "nothing", 5, phase);
      for (let k = 0; k < 4; k++) f.go(0);
      for (const [k, w] of went(f, 5, () => f.go(5)).entries()) expect(w.head, `phase ${phase}, frame ${k}`).toBeLessThan(0.03);
    }
  });

  it("from a walk into a run by the second frame the legs run, not held in the walk's pose", () => {
    for (const phase of [0, 6, 12, 18, 24, 30]) {
      const f = moving(WHO[0], "nothing", 1.6, phase);
      const second = went(f, 2, () => f.go(5))[1]!;
      expect(second.ankles[0] + second.ankles[1], `phase ${phase}`).toBeGreaterThan(0.105);
    }
  });
});

describe("what a stop is (G-2070)", () => {
  /** Whether a man on the way at `was` m/s is stopped, now at `now`. */
  const stops = (was: number, now: number, feet = 1, low = false, act: (f: Figure) => void = () => {}): boolean => {
    const f = moving(WHO[0], "nothing", was);
    act(f);
    return stopsNow(f.rig, now, feet, low);
  };

  it("below 0.9 m/s he stands, and more than 1 m/s at once is no slide to the end of a walk", () => {
    expect(stops(5, 0)).toBe(true);
    expect(stops(5, 0.85)).toBe(true);
    expect(stops(5, 0.95)).toBe(false);
    expect(stops(1.05, 0)).toBe(true);
    expect(stops(0.95, 0)).toBe(false);
  });

  it("only on his feet, neither crouched nor staggered nor striking", () => {
    expect(stops(5, 0, 0.995)).toBe(true);
    expect(stops(5, 0, 0.98)).toBe(false);
    expect(stops(5, 0, 1, true)).toBe(false);
    expect(stops(5, 0, 1, false, (f) => startStagger(f.rig, 0.4))).toBe(false);
    expect(stops(5, 0, 1, false, (f) => startSwing(f.rig, 0, 0.45, 0.3, { own: false }))).toBe(false);
  });

  it("a figure not posed yet has nothing to come from", () => {
    const f = figure("man", 0, "nothing", 0);
    expect(stopsNow(f.rig, 0, 1, false)).toBe(false);
  });
});

describe("into a sprint and out of it (G-2070)", () => {
  /** The torso's lean at a steady `speed`, the mean over a stride (degrees). */
  const leanAt = (speed: number): number => {
    const f = moving(WHO[0], "nothing", speed);
    let sum = 0;
    for (let k = 0; k < 40; k++) {
      f.go(speed);
      sum += tilt(f.rig);
    }
    return sum / 40;
  };

  it("a run leans up to 5 m/s not at all, half way at 5.8 and all of it from 6.6 on", () => {
    const [run, sprint] = [leanAt(5), leanAt(6.6)];
    expect(sprint - run).toBeGreaterThan(10);
    const share = (speed: number): number => (leanAt(speed) - run) / (sprint - run);
    expect(Math.abs(share(4.5))).toBeLessThan(0.05);
    expect(share(5.4)).toBeGreaterThan(0.1);
    expect(share(5.8)).toBeCloseTo(0.5, 1);
    expect(share(6.3)).toBeLessThan(0.97);
    expect(Math.abs(share(7.5) - 1)).toBeLessThan(0.1);
  });

  it("crouched there is none of it, however fast he goes", () => {
    const lean = (speed: number): number => {
      const f = figure("man", 0, "nothing", 0.3, 1);
      for (let k = 0; k < 60; k++) f.frame(speed);
      return tilt(f.rig);
    };
    expect(Math.abs(lean(6.6) - lean(5))).toBeLessThan(4);
  });

  /** How much of the sprint's lean there is, frame by frame after it goes from `from` to `to` m/s. */
  const leans = (from: number, to: number, frames: number): number[] => {
    const f = moving(WHO[0], "nothing", from, 30);
    const [run, sprint] = [leanAt(5), leanAt(6.6)];
    const seen: number[] = [];
    went(f, frames, () => f.go(to), () => seen.push((tilt(f.rig) - run) / (sprint - run)));
    return seen;
  };

  it("comes in over 0.42 s and goes over 0.77 s, half of it in half the time", () => {
    const into = leans(5, 6.6, 40);
    expect(into[12]!).toBeGreaterThan(0.35);
    expect(into[12]!).toBeLessThan(0.65);
    expect(into[20]!).toBeLessThan(0.97);
    expect(into[27]!).toBeGreaterThan(0.95);
    const out = leans(6.6, 5, 60);
    expect(out[22]!).toBeGreaterThan(0.35);
    expect(out[22]!).toBeLessThan(0.65);
    expect(out[38]!).toBeGreaterThan(0.03);
    expect(out[48]!).toBeLessThan(0.05);
  });

  it("slowed to a walk it goes as slowly, stopped at once with the steps to a stand", () => {
    const walk = leans(6.6, 1, 30);
    expect(walk[12]!).toBeGreaterThan(0.5);
    // Off a stand again right after, nothing of the sprint is left.
    const f = moving(WHO[0], "nothing", 6.6);
    for (let k = 0; k < 24; k++) f.go(0.8);
    const twin = moving(WHO[0], "nothing", 0.8);
    expect(Math.abs(tilt(f.rig) - tilt(twin.rig))).toBeLessThan(4);
  });

  it.each([[5, 6.6], [6.6, 5], [5, 3.4], [3.4, 5], [0, 5], [0, 6.6], [6.6, 3.4]] as const)("from %s to %s m/s no joint jumps and the legs go on", (from, to) => {
    for (const who of WHO)
      for (const phase of PHASES.slice(0, 2)) {
        const f = moving(who, "nothing", from, phase);
        const steps = went(f, 30, () => f.go(to), (k, w) => expect(Math.max(w.head, w.arms, w.legs), `${who.join(" ")}, phase ${phase}, frame ${k}`).toBeLessThan(FASTEST * DT + (from === 0 ? 0.11 : 0)));
        // Mean over the frames the pose before goes in: a stride held still in it would show.
        if (from > 0) expect(steps.slice(0, 6).reduce((sum, w) => sum + w.legs, 0) / 6, `${who.join(" ")}, phase ${phase}`).toBeGreaterThan(0.04);
      }
  });
});
