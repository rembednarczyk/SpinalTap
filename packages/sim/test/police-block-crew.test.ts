import { bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { blockOf } from "../src/world/police-block";
import { CREW_WAIT } from "../src/world/police-crew";
import { securityKey } from "../src/world/reinforcements";
import { lanePose } from "../src/world/traffic";
import { fromYaw } from "../src/world/vehicle/frame";
import { placeEntity } from "../src/world/vehicle/world-car";
import { giveLead } from "../src/systems/ai/ganger-perception";
import {
  type BlockScene,
  BLOCK_STRAIGHTS,
  blockScene,
} from "./police-block-scene";

/*
 * The crew of Tessen's road block (ADR-0116 stage 6g, G-1837): out behind its car, the two stand at their posts there
 * while the block holds, not off with the heat's search (18 m off the carriageway before), and once she is past it they
 * are back in at their doors well within `CREW_WAIT` (it waited the 30 s for them and drove off without them before).
 */

const SEEDS = [1, 3, 7] as const;
const median = (xs: readonly number[]): number =>
  [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
/**
 * At the block: no farther from the car's middle than its length (m). Its posts are `COVER_GAP` past its far side, some
 * 2.2-2.7 m off its middle, and the way to them from the door on her side goes round its corners, some 3.2 m off.
 */
const BY_CAR = 2 * bodySpec("tessen-hover").half.z;
/** How short of the block she is when she is put past it (m). */
const NEAR = 10;
const herS = (s: BlockScene): number =>
  projectOn(TRAFFIC_ROUTES[s.route]!.points, s.her.car.pos.x, s.her.car.pos.z)
    .s;
const crewOf = (s: BlockScene) => {
  const u = s.units[2]!;
  return s.sim.world
    .with("security")
    .entities.filter((g) => g.ai && u.crew.includes(securityKey(g.security)));
};
const farthest = (s: BlockScene): number => {
  const car = s.body(s.units[2]!)!.car.pos;
  return Math.max(
    0,
    ...crewOf(s).map((g) =>
      Math.hypot(g.position.x - car.x, g.position.z - car.z),
    ),
  );
};

/** Her car put `at` m along her lane. */
const putHer = (s: BlockScene, at: number): void => {
  const q = lanePose(TRAFFIC_ROUTES[s.route]!, at, 0);
  s.her.car.pos = { ...s.her.car.pos, x: q.x, z: q.z };
  s.her.car.q = fromYaw(q.yaw);
  placeEntity(s.her, s.her.car);
};

/** Steps until the block stands with its crew out (20 s at most): its arc length on her lane. */
const untilStands = (s: BlockScene): number => {
  const u = s.units[2]!;
  for (let i = 0; i < 20 * 60; i++) {
    s.step();
    const b = blockOf(s.sim.domain.flags, u.id);
    if (b && u.stage === "engage" && u.crew.length === 2) return b.s;
  }
  throw new Error("no block stood");
};

/**
 * One seed's run on `st`: the farthest its crew gets from its car while she drives up to `NEAR` short of the
 * block, then, she put 80 m past it, how long from `remount` until it drives off with them in.
 */
const crewRun = (st: (typeof BLOCK_STRAIGHTS)[number], seed: number) => {
  const s = blockScene(st, { seed });
  const u = s.units[2]!;
  const at = untilStands(s);
  let far = 0;
  for (let i = 0; i < 20 * 60 && herS(s) < at - NEAR; i++) {
    s.step();
    far = Math.max(far, farthest(s));
  }
  putHer(s, at + 80);
  let [called, off] = [-1, -1];
  for (let i = 0; i < (CREW_WAIT + 4) * 60 && off < 0; i++) {
    s.step();
    if (u.stage === "remount" && called < 0) called = i / 60;
    if (called >= 0 && u.stage === "respond") off = i / 60;
  }
  return { far, back: off - called, left: u.crew.length };
};

describe("the road block's crew (ADR-0116 stage 6g, G-1837)", () => {
  // One test a seed and the medians after them (as `police-block.test.ts`); a test run alone runs the seeds it lacks.
  const runs = new Map<string, ReturnType<typeof crewRun>>();
  const runOf = (
    st: (typeof BLOCK_STRAIGHTS)[number],
    seed: number,
  ): ReturnType<typeof crewRun> => {
    const key = `${st.name}:${seed}`;
    let r = runs.get(key);
    if (!r) runs.set(key, (r = crewRun(st, seed)));
    return r;
  };
  const CASES = BLOCK_STRAIGHTS.flatMap((st) =>
    SEEDS.map((seed) => [st.name, seed, st] as const),
  );

  it.each(CASES)(
    "%s (seed %i): its crew by its car while the block holds, back in when she is past it",
    (name, seed, st) => {
      const o = runOf(st, seed);
      expect(o.far, `${name} seed ${seed}`).toBeLessThanOrEqual(BY_CAR);
      expect(o.left, `${name} seed ${seed}`).toBe(0);
    },
  );

  it.each(BLOCK_STRAIGHTS.map((st) => [st.name, st] as const))(
    "%s: by its car, and off with its crew in under half of CREW_WAIT (median of seeds 1, 3, 7)",
    (name, st) => {
      const all = SEEDS.map((seed) => runOf(st, seed));
      expect(median(all.map((o) => o.far)), name).toBeLessThanOrEqual(BY_CAR);
      expect(median(all.map((o) => o.back)), name).toBeGreaterThan(0);
      expect(median(all.map((o) => o.back)), name).toBeLessThan(CREW_WAIT / 2);
    },
  );

  it("a lead from elsewhere (a noise, the heat's search) does not take its crew off its posts", () => {
    const s = blockScene(BLOCK_STRAIGHTS[0]!);
    const at = untilStands(s);
    // At its posts first, round the car from the door on her side; she still far short of it.
    for (let i = 0; i < 6 * 60; i++) s.step();
    expect(s.units[2]!.acts).toEqual([]);
    expect(farthest(s)).toBeLessThanOrEqual(BY_CAR);
    putHer(s, at - 150);
    const her = s.her.car.pos;
    // A noise on her lane 20 m short of the block, on the crew's level (a lead a floor off, one keeping to its floor only looks towards, G-929).
    const noise = lanePose(TRAFFIC_ROUTES[s.route]!, at - 20, 0);
    for (const g of crewOf(s))
      giveLead(g, { x: noise.x, y: g.position.y, z: noise.z });
    let far = 0;
    for (let i = 0; i < 3 * 60; i++) {
      s.step();
      far = Math.max(far, farthest(s));
    }
    expect(far).toBeLessThanOrEqual(BY_CAR);
    // One fighting keeps where it last had her: its fight's, not a search's.
    const g = crewOf(s)[0]!;
    g.ai!.alerted = true;
    g.ai!.lastKnown = { x: her.x, y: her.y, z: her.z };
    s.step();
    expect(g.ai!.lastKnown).not.toBeNull();
  });
});
