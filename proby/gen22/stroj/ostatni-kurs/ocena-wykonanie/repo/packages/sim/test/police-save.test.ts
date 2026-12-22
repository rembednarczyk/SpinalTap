import { type SaveSnapshot, hm } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { patrolAt, patrolBeats } from "../src/world/police-patrol";
import { type PoliceStage, callPolice } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * Tessen's units on calls through a save (ADR-0116 stage 5b, v59, G-1211): saved and loaded while one
 * drives to the call or secures its place, far from the player with no body or near her as a car with
 * its crew out, the loaded game goes on as the game played on does, bit for bit. The street's traffic is
 * off: it is not saved (ADR-0050), and a unit's driver gives way to it.
 */

/** Grafa's beat on the Nabrzeże: 480 m of a main road. */
const GRAFA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
const ROUTE = TRAFFIC_ROUTES[GRAFA.route]!;
/** Plac Zamkowy's beat, two kilometres off Grafa's. */
const FAR = TRAFFIC_ROUTES[patrolBeats().find((x) => TRAFFIC_ROUTES[x.route]!.street === "Plac Zamkowy")!.route]!;

let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

const load = (save: SaveSnapshot): Simulation => Simulation.fromSnapshot(JSON.parse(JSON.stringify(save)) as SaveSnapshot, undefined, "off", "off");

/** A game of seed `seed` the first minute Grafa's patrol is far enough along its beat, a call 90 m on of it; she 20 m past the call, her back to it, or two kilometres off. */
const called = (seed: number, near: boolean): Simulation => {
  const sim = load({ ...tenOClock(), seed });
  const s = (k: number) => patrolAt(seed, GRAFA.unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => s(i) > 60 && s(i) < ROUTE.length - 240)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  const at = patrolAt(seed, GRAFA.unit, sim.clock).s;
  const her = near ? lanePose(ROUTE, at + 110, 7) : lanePose(FAR, 30, 6);
  teleportPlayer(sim, ground(her.x, her.z, 0.05), her.yaw);
  sim.step();
  const p = lanePose(ROUTE, at + 90, 5);
  callPolice(sim.session.police, ground(p.x, p.z, 0), 20);
  return sim;
};

/** What of a game the save must carry on alike: the calls and units, their cars, and their crews' saved states. */
const trace = (sim: Simulation): string => {
  const save = sim.snapshot(null, "t", "");
  const keys = new Set((save.police?.units ?? []).flatMap((u) => u.crew ?? []));
  const crew = (save.reinforcements?.people ?? []).filter((p) => keys.has(`security:${p.n}@${p.since}`));
  return JSON.stringify({ police: save.police ?? null, crew });
};

const stage = (sim: Simulation): PoliceStage | undefined => sim.session.police.units[0]?.stage;

/** Saved now and loaded: its stage, whether it had its body then and its crew out, and the loaded game alike with the one played on 120 and 600 steps on. */
const alike = (sim: Simulation): { stage: PoliceStage | undefined; body: boolean; crew: number; at120: boolean; at600: boolean } => {
  const save = sim.snapshot(null, "t", "");
  const loaded = load(save);
  const unit = save.police?.units[0];
  const keys = new Set(unit?.crew ?? []);
  const crew = (save.reinforcements?.people ?? []).filter((p) => keys.has(`security:${p.n}@${p.since}`)).length;
  const out = { stage: stage(sim), body: unit?.car !== undefined, crew, at120: false, at600: false };
  for (let i = 1; i <= 600; i++) {
    sim.step();
    loaded.step();
    if (i === 120) out.at120 = trace(loaded) === trace(sim);
  }
  out.at600 = trace(loaded) === trace(sim);
  return out;
};

/** Saved 1 s into the drive, then 0.5 s into securing the place (or as the first ten seconds after the load end, in it). */
const both = (seed: number, near: boolean) => {
  const sim = called(seed, near);
  for (let i = 0; i < 60; i++) sim.step();
  const driving = alike(sim);
  if (stage(sim) !== "engage") {
    for (let i = 0; i < 40 * 60 && stage(sim) !== "engage"; i++) sim.step();
    for (let i = 0; i < 30; i++) sim.step();
  }
  return { driving, engaged: alike(sim) };
};

// A new game costs a second or two, a load a fraction: made once, before the tests' clocks start.
beforeAll(() => void tenOClock());

describe("Tessen's units on calls through a save (ADR-0116 stage 5b, G-1211)", () => {
  for (const seed of [3, 404, 17]) {
    it(`goes on alike after a load, near her and far from her (seed ${seed})`, () => {
      for (const near of [false, true]) {
        const r = both(seed, near);
        expect(r.driving).toEqual({ stage: "respond", body: near, crew: 0, at120: true, at600: true });
        // Near her its crew is out (two of the heat's reinforcements), far off it has none of bodies.
        expect(r.engaged).toEqual({ stage: "engage", body: near, crew: near ? 2 : 0, at120: true, at600: true });
      }
    });
  }

  // Stage 5b2: saved with its crew in the clips at the doors, each a game of its own (seed 3, she 20 m off).
  const acts = (sim: Simulation) => sim.session.police.units[0]?.acts ?? [];
  const until = (sim: Simulation, done: () => boolean): Simulation => {
    for (let i = 0; i < 80 * 60 && !done(); i++) sim.step();
    return sim;
  };
  const getting = (sim: Simulation, walking: boolean) => acts(sim).some((a) => a.act.kind === "enter" && (a.act.walk?.length ?? 0) > 0 === walking && (walking || a.act.t > 2));

  it("its crew a second into getting out by their doors goes on alike after a load (stage 5b2)", () => {
    const sim = called(3, true);
    until(sim, () => stage(sim) === "dismount");
    for (let i = 0; i < 60; i++) sim.step();
    expect(acts(sim).map((a) => [a.act.kind, a.right])).toEqual([["exit", false], ["exit", true]]);
    expect(alike(sim)).toEqual({ stage: "dismount", body: true, crew: 2, at120: true, at600: true });
  });

  for (const walking of [true, false]) {
    it(`its crew ${walking ? "on its last steps to its door" : "half way through getting in"} goes on alike after a load (stage 5b2)`, () => {
      const sim = called(3, true);
      until(sim, () => getting(sim, walking));
      expect(getting(sim, walking)).toBe(true);
      expect(alike(sim)).toMatchObject({ stage: "remount", body: true, at120: true, at600: true });
    });
  }

  it("a unit of a beat the map does not know is dropped on loading, the rest load", () => {
    const unit = (n: number) => ({
      unit: n,
      call: { at: { x: 0, y: 0, z: 0 }, kind: "secure" as const, seconds: 60 },
      stage: "engage" as const,
      path: { points: [[0, 0], [10, 0]] as const, speeds: [10, 10], cost: 1 },
      ...{ along: 10, left: 30, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0 },
      input: { throttle: 0, brake: 1, steer: 0, handbrake: true },
    });
    const sim = load({ ...tenOClock(), police: { calls: [], units: [unit(999), unit(GRAFA.unit)] } });
    expect(sim.session.police.units.map((u) => u.unit)).toEqual([GRAFA.unit]);
    sim.step();
  });
});
