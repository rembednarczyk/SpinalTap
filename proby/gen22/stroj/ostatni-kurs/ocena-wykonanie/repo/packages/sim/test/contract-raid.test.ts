import { describe, expect, it } from "vitest";
import { type Contract, type ContractSiteId, type Vec3, contractTag } from "@seki/core";
import { CONTRACT_SITE_SPAWNS, type Entity, HANA_SPOT, SIM_HZ, SITE_PLANS, STALL_KEEPERS, Simulation, ground, NPC_EYE_HEIGHT } from "../src";
import { chestOf, clearSight, eyeOf, lineOfSight } from "../src/world/hitscan";
import { BY_OYAJI, byKey, byOyaji, input, teleportPlayer } from "./helpers";

/**
 * The raid on Oyaji waits for her (ADR-0110 §2, G-1014): Hana's protection wave turns up once she
 * is by him on P3, out of her sight, and some 15 s and more of its walk from him and her; if she
 * dawdles, after its limit. Pattern: the AI Director of Left 4 Dead (a wave started by a trigger
 * volume, a lull before the fight, spawns out of the players' sight), on fixed points of the content.
 * Before, the wave turned up on P2 6.5 or 9.5 s after the job was taken, 5 s from Oyaji, while she
 * was still on the stairs 32 m and three floors from him.
 */

/** Seconds from the wave's turning up to its first contact she must have, at the least (ADR-0110 §2). */
const LULL = 15;
/** "By him": within the Hebi guns' reach of his post across the plan, on his floor (`SitePlan.onWay`). */
const NEAR = 15;
/** Seconds after the acceptance the wave comes by even if she has not come by him. */
const LIMIT = 45;
/** Seeds whose protection job is each raid (the site is rolled at the acceptance). */
const SEED: Readonly<Record<"raid_north" | "raid_east", number>> = { raid_east: 5, raid_north: 7 };
const OYAJI = STALL_KEEPERS.oyaji;
/** Seconds by which the wave has come up to him or her: it does reach them (a walk of some 17-24 s). */
const ARRIVES = 30;
/** P3's landing at the head of the P2-P3 escalator, on the wave's way to Oyaji (G-1014's review of #1186). */
const LANDING = { x: 416.9, z: 40.8 };

/** Lane A's and lane B's middles along the atrium's south edge, where the escalators run (`mall-plan.ts`). */
const LANE_A = 40.75;
const LANE_B = 42.35;
/**
 * From Hana's cart to Oyaji at a run's pace: into the hall by its east door, up the three scissor
 * escalators (P0 to P1 west in lane A, P1 to P2 east in lane B, P2 to P3 west in lane A) and east
 * along P3's south gallery to his counter. Some 75 m.
 */
const WAY_TO_OYAJI: readonly { x: number; z: number }[] = [
  { x: 425.6, z: LANE_A },
  { x: 416.6, z: LANE_A },
  { x: 416.6, z: LANE_B },
  { x: 425.2, z: LANE_B },
  { x: 425.2, z: LANE_A },
  { x: 416.6, z: LANE_A },
  { x: 416.8, z: 38.5 },
  { x: 426.5, z: 38.5 },
  BY_OYAJI,
];

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Hana's protection job with seed `seed`, taken at her cart. */
const protection = (seed: number): { sim: Simulation; c: Contract } => {
  const sim = Simulation.create({ seed });
  teleportPlayer(sim, ground(HANA_SPOT.x - 1.5, HANA_SPOT.z), Math.PI / 2);
  sim.step();
  sim.enqueue({ type: "accept-contract", kind: "protect" });
  sim.step();
  const c = sim.domain.contracts.active;
  if (!c) throw new Error("no protection job");
  return { sim, c };
};

const waveOf = (sim: Simulation, c: Contract): Entity[] => [...sim.world.with("ai")].filter((e) => e.tag === contractTag(c.id));

/** One step of a run (no sprint) towards `to`, turning to it; false once there. */
const runTowards = (sim: Simulation, to: { x: number; z: number }): boolean => {
  const p = sim.player()!;
  if (flat(p.position, to) < 0.3) return false;
  const want = Math.atan2(to.x - p.position.x, to.z - p.position.z);
  sim.step(input({ moveZ: 1, lookYaw: Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) }));
  return true;
};

/** Is a wave's ganger within its weapon's reach of Oyaji or of her, with a line to them (the tree's conditions)? */
const inContact = (sim: Simulation, g: Entity): boolean => {
  const range = g.ai!.attackRange;
  const oyaji = byKey(sim, "oyaji");
  const p = sim.player()!;
  if (oyaji && flat(g.position, oyaji.position) <= range && lineOfSight(sim.world, eyeOf(g), chestOf(oyaji))) return true;
  return flat(g.position, p.position) <= range && clearSight(sim.world, eyeOf(g), chestOf(p));
};

/** Does she see the ganger's chest from her eye? */
const seenByHer = (sim: Simulation, g: Entity): boolean => clearSight(sim.world, eyeOf(sim.player()!), chestOf(g));

/** A walk along `legs` and then a stand: the leg she is on and the steps since it began. */
interface Walk {
  readonly legs: readonly { x: number; z: number }[];
  leg: number;
  steps: number;
}
const walkOf = (legs: readonly { x: number; z: number }[]): Walk => ({ legs, leg: 0, steps: 0 });

/**
 * Runs the rest of the walk's legs, then stands, until the first contact; the seconds since the walk
 * began, Infinity past `seconds` of it (the walk past the lull is not run: some 17 s,
 * `contract-plans.ts`, at four gangers' cost a step). Called again, it goes on from where it stopped.
 */
const untilContact = (sim: Simulation, c: Contract, walk: Walk, seconds: number): number => {
  while (walk.steps < seconds * SIM_HZ) {
    walk.steps++;
    while (walk.leg < walk.legs.length && flat(sim.player()!.position, walk.legs[walk.leg]!) < 0.3) walk.leg++;
    if (walk.leg < walk.legs.length) runTowards(sim, walk.legs[walk.leg]!);
    else sim.step();
    if (waveOf(sim, c).some((g) => inContact(sim, g))) return walk.steps / SIM_HZ;
  }
  return Infinity;
};

type Site = "raid_north" | "raid_east";
const SITES = ["raid_north", "raid_east"] as const satisfies readonly Site[];
/** A raid's game, carried on by tests one after the other, and her walk in it. */
interface Run {
  readonly sim: Simulation;
  readonly c: Contract;
  walk: Walk;
}

/**
 * A game of each raid carried on through `stages` by tests one after the other (vitest runs a
 * file's tests in order): `through(site, k)` runs the stages before `k` the game has not run yet,
 * then `k`, so a test run alone (`-t`) starts from its own place. A stage that failed fails the
 * ones after it.
 */
const staged = (stages: readonly ((run: Run, site: Site) => void)[]): ((site: Site, k: number) => void) => {
  const games = new Map<Site, { run: Run; done: number; failed: boolean }>();
  return (site, k) => {
    let g = games.get(site);
    if (!g) games.set(site, (g = { run: { ...protection(SEED[site]), walk: walkOf([]) }, done: 0, failed: false }));
    while (g.done <= k) {
      if (g.failed) throw new Error(`${site}: a stage before this test's failed`);
      try {
        stages[g.done]!(g.run, site);
        g.done++;
      } catch (e) {
        g.failed = true;
        throw e;
      }
    }
  };
};

/** She runs from Hana's cart along `WAY_TO_OYAJI` till the wave turns up; the leg she is on and the steps run. */
const runTillWave = ({ sim, c }: Run): { leg: number; steps: number } => {
  let leg = 0;
  let steps = 0;
  for (; leg < WAY_TO_OYAJI.length && steps < 60 * SIM_HZ && waveOf(sim, c).length === 0; steps++) {
    if (!runTowards(sim, WAY_TO_OYAJI[leg]!)) leg++;
  }
  return { leg, steps };
};

/** The lull's wait in parts, a test each: one took 14-17 s on CI's runners (13.12), near the 20 s limit. */
const PARTS = [1, 2, 3] as const;
/** Waiting on along her walk to the end of the lull's `part` of `PARTS`: no contact yet. */
const lullPart =
  (part: number) =>
  ({ sim, c, walk }: Run): void => {
    expect(untilContact(sim, c, walk, (LULL * part) / PARTS.length)).toBe(Infinity);
  };

/** Each raid's game by Oyaji: the run up to him, the lull with no contact in its parts, the contact. */
const byHim = staged([
  (run, site) => {
    const { sim, c } = run;
    expect(c.siteId).toBe(site);
    const { leg, steps } = runTillWave(run);
    const wave = waveOf(sim, c);
    const p = sim.player()!.position;
    expect(wave, `still none after ${(steps / SIM_HZ).toFixed(1)} s at leg ${leg}`).toHaveLength(c.targets);
    // Turned up as she came by him: in the trigger volume, on his floor, and before the limit (no sooner).
    expect(flat(p, OYAJI), `${(steps / SIM_HZ).toFixed(1)} s`).toBeLessThanOrEqual(NEAR + 0.1);
    expect(Math.abs(p.y - OYAJI.y)).toBeLessThan(1.5);
    expect(steps).toBeLessThan(LIMIT * SIM_HZ);
    for (const g of wave) expect(seenByHer(sim, g), g.key).toBe(false);
    run.walk = walkOf(WAY_TO_OYAJI.slice(leg));
  },
  ...PARTS.map(lullPart),
  ({ sim, c, walk }) => {
    const contact = untilContact(sim, c, walk, ARRIVES);
    expect(contact).toBeGreaterThan(LULL);
    expect(contact, "the wave never reached him or her").toBeLessThan(ARRIVES);
  },
]);

/** Each raid's game on P3's landing: the run till the wave turns up, then the lull there in its parts. */
const onLanding = staged([
  (run) => {
    runTillWave(run);
    expect(waveOf(run.sim, run.c)).toHaveLength(run.c.targets);
    // Up the last of the escalator to the landing at its head, and waiting there, where the wave comes up.
    run.walk = walkOf([{ x: 416.6, z: LANE_A }, LANDING]);
  },
  ...PARTS.map(lullPart),
]);

const sitePart = SITES.flatMap((site) => PARTS.map((part) => [site, part] as const));

describe("the raid on Oyaji waits for her (ADR-0110 §2)", () => {
  // Each raid's game goes on through several tests (`staged`): the run up to Oyaji, the lull with no
  // contact, the contact: as one test each took 13-16 s on the fast runners and 18-23 s on the slow
  // ones (AMD EPYC 7763, 30.11), over the 20 s limit, three quarters of it the wait; the lull, too,
  // went in parts after 14-20.5 s on CI (13.12, #1711). The same steps and the same checks.
  it.each(SITES)("%s: she runs from Hana's cart to Oyaji; the wave turns up once she is by him, out of her sight", (site) => byHim(site, 0));

  it.each(sitePart)(`%s: by Oyaji, no contact for ${LULL} s after the wave turned up (part %i of ${PARTS.length})`, (site, part) => byHim(site, part));

  it.each(SITES)("%s: by Oyaji, the first contact does come", (site) => byHim(site, PARTS.length + 1));

  it.each(SITES)(`%s: she stops on P3's landing over the escalator as it turns up (the wave there)`, (site) => onLanding(site, 0));

  it.each(sitePart)(`%s: on P3's landing: still ${LULL} s and more to the first contact (part %i of ${PARTS.length})`, (site, part) => onLanding(site, part));

  it("she dawdles at Hana's cart: the wave comes after the limit, not before, out of her sight", () => {
    const { sim, c } = protection(SEED.raid_east);
    const limit = LIMIT * SIM_HZ;
    let n = 0;
    for (; n < limit + 2 && waveOf(sim, c).length === 0; n++) sim.step();
    expect(n).toBeGreaterThanOrEqual(limit - 2);
    expect(n).toBeLessThanOrEqual(limit + 1);
    for (const g of waveOf(sim, c)) expect(seenByHer(sim, g), g.key).toBe(false);
  });

  it("waits while she sees its way in, and comes once she looks elsewhere", () => {
    const { sim, c } = protection(SEED.raid_east);
    const [first] = CONTRACT_SITE_SPAWNS.raid_east;
    // On Lubartowska's pavement a few metres from its first point, over the limit.
    teleportPlayer(sim, ground(first!.x - 0.5, first!.z + 6), Math.PI);
    for (let i = 0; i < LIMIT * SIM_HZ + 30; i++) sim.step();
    expect(waveOf(sim, c)).toEqual([]);
    teleportPlayer(sim, ground(HANA_SPOT.x - 1.5, HANA_SPOT.z), Math.PI / 2);
    sim.step();
    sim.step();
    expect(waveOf(sim, c)).toHaveLength(c.targets);
  });

  it("every raid's point is out of sight of her by Oyaji, and past 25 m from Hana or a storey off her", () => {
    const { sim } = protection(SEED.raid_east);
    byOyaji(sim);
    sim.step();
    const watch: Vec3[] = [BY_OYAJI, { ...BY_OYAJI, x: 416.8, z: 38.5 }, { ...BY_OYAJI, x: 417, z: LANE_A }, { ...BY_OYAJI, x: 426.5, z: 48.5 }];
    for (const site of ["raid_north", "raid_east"] as const satisfies readonly ContractSiteId[]) {
      expect(SITE_PLANS[site]?.onWay).toEqual({ near: OYAJI, radius: NEAR, limit: LIMIT });
      for (const at of CONTRACT_SITE_SPAWNS[site]) {
        const chest = { ...at, y: at.y + 1.25 };
        for (const w of watch) expect(clearSight(sim.world, { ...w, y: w.y + NPC_EYE_HEIGHT }, chest), `${site} ${at.x},${at.z} from ${w.x},${w.z}`).toBe(false);
        expect(flat(at, HANA_SPOT) > 25 || Math.abs(at.y - HANA_SPOT.y) >= 3, `${site} ${at.x},${at.z}`).toBe(true);
      }
    }
  });
});
