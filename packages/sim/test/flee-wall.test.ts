import { describe, expect, it } from "vitest";
import { FLEE_RADIUS, Simulation } from "../src";
import { solidIndexOf } from "../src/world/solid-index";
import { type RouteWalk, passerbyOnDeptak, residentNamed, run, setWalkerDown, teleportPlayer } from "./helpers";

/** A fresh game with the deptak's crowd out (ADR-0041), on a street hostile to the player (ADR-0070). */
const hostileCrowd = (seed: number): Simulation => {
  const snap = Simulation.create({ seed, crowd: "high" }).snapshot(null, "test", "");
  const reputation = { ...snap.domain.reputation, civilians: -60 };
  return Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, reputation } }, undefined, "high");
};

const byId = (sim: Simulation, id: number) => [...sim.world].find((e) => e.id === id)!;

/** A scene's walker as the tables of 27.11 dealt it out: where it set off and how it walked its route, if it had one. */
interface Scene {
  readonly at: readonly [number, number];
  readonly walk?: RouteWalk;
}

/**
 * Each scene's walker by its seed and number. A scene is the place, not the walker: when the map's
 * content deals the crowd out anew (the street graph's pavements of ADR-0104 E3 do), the walker is
 * set down there with the walk it had there, and the escape it runs is the one of that place still.
 */
const SCENES: Readonly<Record<string, Scene>> = {
  "3:1002001": { at: [425, -29.86] },
  "3:1002002": { at: [338.99829068355734, -106.33622015033131], walk: { speed: 1.2710543111432344, heading: -2.9070202309434245 } },
  "3:1002003": { at: [425.52, -29.33] },
  "3:1002004": { at: [339.1737328197229, -46.04243604409879], walk: { speed: 1.2157225218135863, heading: 1.768437165030821 } },
  "3:1002009": { at: [396.56962067276055, -98.83277925811167], walk: { speed: 1.1587881255196408, heading: -1.4819721419837466 } },
  "7:1002001": { at: [310.9, -99.89] },
  "11:1002001": { at: [312.8, -99.89] },
  "17:1002004": { at: [297.32890726131046, -34.039079819391], walk: { speed: 1.247004289040342, heading: -1.0739588842004129 } },
  "17:1002005": { at: [269.62444087781273, -148.2461684885348], walk: { speed: 1.255298160435632, heading: 0.2179987046873962 } },
  "17:1002008": { at: [242.82, -107.18] },
  "23:1002006": { at: [253.25, -151.68] },
  "29:1002002": { at: [337.74852663993227, -100.56881248805628], walk: { speed: 1.2055629728827626, heading: 0.23475252681056222 } },
  "29:1002006": { at: [427.06, -90.52] },
  "43:1002008": { at: [362.35, -89.37] },
};

/** The walker `id` of the game `seed`, set down in its scene if the crowd put it elsewhere. */
const sceneWalker = (sim: Simulation, seed: number, id: number) => {
  const walker = passerbyOnDeptak(sim, 2, (e) => e.id === residentNamed(sim, id));
  const { at: [x, z], walk } = SCENES[`${seed}:${id}`]!;
  if (Math.hypot(walker.position.x - x, walker.position.z - z) > 1e-6) setWalkerDown(sim, walker, x, z, walk);
  return walker;
};

/** A turn of the heading between two steps this sharp (radians) is a jump, not a curve. */
const JUMP = 0.4;
/** The first two seconds are the escape itself; how close it comes is read after them. */
const SETTLE = 120;

/** A player running after the walker at `speed` (m/s) who stops `stop` metres from it. */
type Chase = { speed: number; stop: number };

/**
 * Runs the escape of the walker `id` from the player `dx`, `dz` metres off it for `steps` steps
 * (five seconds): how many times its heading jumped while it ran (`lateJumps` in the second half)
 * and its sharpest turn, in how many steps it ran back towards the player and in how many of the
 * second half it ran at all (`late`), how close to the player it came after `SETTLE`, where it
 * ended up and how far from where it set off (`gone`). With `chase` the player runs after it;
 * `edit` changes the street before the escape.
 */
const watchEscape = (seed: number, id: number, dx: number, dz = 0, chase?: Chase, steps = 300, edit?: (sim: Simulation) => void) => {
  const sim = hostileCrowd(seed);
  edit?.(sim);
  const walker = sceneWalker(sim, seed, id);
  const at = { ...byId(sim, walker.id).position };
  teleportPlayer(sim, { x: at.x + dx, y: at.y, z: at.z + dz });
  let p = sim.player()!.position;
  let jumps = 0;
  let lateJumps = 0;
  let towards = 0;
  let closest = Infinity;
  let sharpest = 0;
  let late = 0;
  let last: number | null = null;
  for (let i = 0; i < steps; i++) {
    run(sim, 1);
    const e = byId(sim, walker.id);
    const ox = e.position.x - p.x;
    const oz = e.position.z - p.z;
    const d = Math.hypot(ox, oz);
    if (i >= SETTLE) closest = Math.min(closest, d);
    if (chase && d > chase.stop) {
      const s = Math.min(chase.speed / 60, d - chase.stop);
      teleportPlayer(sim, { x: p.x + (ox / d) * s, y: p.y, z: p.z + (oz / d) * s });
      p = sim.player()!.position;
    }
    if (Math.hypot(e.velocity!.x, e.velocity!.z) < 0.05) continue;
    if (i >= steps / 2) late++;
    if ((e.velocity!.x * ox + e.velocity!.z * oz) / d < -0.05) towards++;
    const turn = last === null ? 0 : Math.abs(Math.atan2(Math.sin(e.yaw - last), Math.cos(e.yaw - last)));
    sharpest = Math.max(sharpest, turn);
    if (turn > JUMP) jumps++;
    if (turn > JUMP && i >= steps / 2) lateJumps++;
    last = e.yaw;
  }
  const e = byId(sim, walker.id);
  return { jumps, lateJumps, towards, late, closest, sharpest, distance: Math.hypot(e.position.x - p.x, e.position.z - p.z), gone: Math.hypot(e.position.x - at.x, e.position.z - at.z) };
};

// Walkers of the deptak's crowd routes whose way away from the player runs into a wall.
const ALONG_A_WALL = [
  // Seed 3, walker 1002004, player 2 m off (G-317): 23 jumps of 0.8 rad in 0.4 s.
  { seed: 3, id: 1002004, dx: 2, was: 23 },
  // The same 1 m off: 9 jumps.
  { seed: 3, id: 1002004, dx: 1, was: 9 },
  // Seed 17, the player on the other side: 19 jumps.
  { seed: 17, id: 1002004, dx: -2, was: 19 },
  // Another walker: 37 jumps, and as many with a switch margin of 1.5 m.
  { seed: 3, id: 1002003, dx: 2, was: 37 },
] as const;

describe("an escape along a wall (G-317)", () => {
  for (const { seed, id, dx, was } of ALONG_A_WALL) {
    it(`keeps its heading instead of swinging between two open ways (seed ${seed}, walker ${id}, player ${dx} m off, ${was} jumps before)`, () => {
      const w = watchEscape(seed, id, dx);
      // A turn off the wall, round the corner and back away: no more than that.
      expect(w.jumps).toBeLessThanOrEqual(4);
      // It still gets away and does not stick to the wall.
      expect(w.distance).toBeGreaterThanOrEqual(FLEE_RADIUS);
    });
  }

  // Seed 3, walker 1002009, the player 2 m off: it set off on the heading it walked on, kept it
  // for a step and turned by 1.5 rad on the next.
  it("sets off straight away, not on the heading it walked on (seed 3, walker 1002009)", () => {
    expect(watchEscape(3, 1002009, -2).sharpest).toBeLessThan(1);
  });

  // Seed 11, walker 1002001 in a blind alley by (308; -101): it cannot get the flee radius away
  // and has always swung there. Keeping a way must not run it back towards the player.
  const BLIND_ALLEY = [
    // Before G-317: 63 steps towards the player. The first fix kept ways back: 107.
    { dz: 2, towards: 63, closest: 5.6 },
    // Before G-317: 4 steps towards. The first fix: 101; a switch margin of 0.5 m: 7.
    { dz: 1, towards: 4, closest: 5.4 },
  ] as const;
  for (const { dz, towards, closest } of BLIND_ALLEY) {
    it(`in a blind alley it comes no closer to the player than before (player ${dz} m off)`, () => {
      const w = watchEscape(11, 1002001, 0, dz);
      expect(w.towards).toBeLessThanOrEqual(towards);
      expect(w.closest).toBeGreaterThanOrEqual(closest);
    });
  }

  // At the end of the alley the ways on shut within the probe one after another, and whenever all
  // of them did it took a way back towards the player and in again (G-328): it ran on the spot,
  // 5.7 m off the player, for as long as the player stood there.
  it("cornered at the end of the alley it stands instead of running on the spot (player 2 m off, 509 jumps in 10 s before)", () => {
    const w = watchEscape(11, 1002001, 0, 2, undefined, 480);
    expect(w.late).toBe(0);
    expect(w.jumps).toBeLessThanOrEqual(20);
    expect(w.closest).toBeGreaterThanOrEqual(5.6);
  });

  // The same walker with the player running after it from behind: it gets out up the alley
  // towards (332; -74). Keeping the way it ran on while the way closer to straight away bent
  // round a corner turned it off into the corner by (316; -95), where it swung back and forth
  // at the player's feet.
  const PURSUIT = [
    // Kept so: 83 steps towards the player, 1.16 m off it.
    { dz: -1, speed: 4, stop: 1.5 },
    // Kept so: 87 steps towards, 0.76 m off.
    { dz: -2, speed: 6, stop: 1 },
  ] as const;
  for (const { dz, speed, stop } of PURSUIT) {
    it(`chased up the alley it does not turn into the corner (player ${-dz} m behind at ${speed} m/s, stopping ${stop} m off)`, () => {
      const w = watchEscape(11, 1002001, 0, dz, { speed, stop });
      expect(w.towards).toBe(0);
      expect(w.closest).toBeGreaterThanOrEqual(stop - 0.05);
    });
  }
});

// Walkers whose way away from the player grazes a corner: the knee-high line to the point
// ahead opened and closed every step, and the walker swung between it and the way round.
const PAST_A_CORNER = [
  // Seed 17, walker 1002005, player 2 m off (G-326): 25 jumps of 0.42 rad.
  { seed: 17, id: 1002005, dx: 2, dz: 0, was: 25 },
  // The same 1 m off: 43 jumps.
  { seed: 17, id: 1002005, dx: 1, dz: 0, was: 43 },
  // Seed 23, walker 1002006 by (262; -81), on the same way away all along: 6 jumps of 0.5 rad.
  { seed: 23, id: 1002006, dx: 0, dz: 1, was: 6 },
  // Seed 29, walker 1002006: 258 jumps, stuck 2.46 m off. Its way round bends by more than
  // 0.05 rad a step: with that tolerance it lets go of it again (67 jumps, 2.45 m off).
  { seed: 29, id: 1002006, dx: 0, dz: 2, was: 258 },
] as const;

describe("an escape past a corner (G-326)", () => {
  for (const { seed, id, dx, dz, was } of PAST_A_CORNER) {
    it(`keeps to the way round instead of swinging back to the straight line (seed ${seed}, walker ${id}, ${was} jumps before)`, () => {
      const w = watchEscape(seed, id, dx, dz);
      expect(w.jumps).toBeLessThanOrEqual(2);
      expect(w.distance).toBeGreaterThanOrEqual(FLEE_RADIUS);
    });
  }

  // Seed 43, walker 1002008, player 2 m off by (309; -99): its way out leads round past the
  // player. A rule that ran it on to the point a probe ahead when the way round turned back
  // (since withdrawn) pinned it against a wall 2.69 m off the player, running on the spot.
  it("takes the way round even when it leads back past the player (seed 43, walker 1002008)", () => {
    expect(watchEscape(43, 1002008, 2).distance).toBeGreaterThanOrEqual(FLEE_RADIUS);
  });
});

/**
 * The row of posts on Narutowicza by (267; -151) without the two chains the orthophoto does not
 * show (G-1056): the posts at (266.6; -153.5) and (267.8; -147.8) keep only themselves. Once the
 * tables drop those chains too, there is nothing left to take off.
 */
const rowWithGaps = (sim: Simulation): void => {
  for (const e of solidIndexOf(sim.world).near(265, -156, 269, -145, true)) {
    const [post, chain] = e.prisms ?? [];
    if (!post || !chain || !e.seeThrough) continue;
    if (![[266.6, -153.5], [267.8, -147.8]].some(([x, z]) => Math.hypot(e.position.x - x!, e.position.z - z!) < 0.05)) continue;
    sim.world.remove(e);
    Object.assign(e, { prisms: [post], solid: post.box });
    sim.world.add(e);
  }
};

describe("an escape along a row of posts with gaps (G-1069)", () => {
  // Seed 17, walker 1002005 runs south along the row: the way straight away from the player opened
  // through a gap and shut at the next post while the walk round the posts ran on alongside, and
  // it swung between that walk and the slant. Jumps with the player 1, 1.25 and 1.5 m off: 4, 3, 3;
  // their median against G-326's bound (a turn to the gap and one round the chain beyond it).
  it("keeps to the walk along the row instead of swinging to the slant and back", () => {
    const runs = [1, 1.25, 1.5].map((dx) => watchEscape(17, 1002005, dx, 0, undefined, 300, rowWithGaps));
    const jumps = runs.map((w) => w.jumps).sort((a, b) => a - b);
    expect(jumps[1]).toBeLessThanOrEqual(2);
    for (const w of runs) expect(w.distance).toBeGreaterThanOrEqual(FLEE_RADIUS);
  });
});

describe("an escape through a gap narrower than the body (G-338)", () => {
  // Seed 17, walker 1002008 by (242.8; -107.2), chased from the south at 4 m/s up to 2 m: the way
  // straight away runs between a lamp post and a planter 0.2 m apart. The knee-high line went
  // through, the body did not: 242 jumps of a quarter turn on the spot, 0.1 m from where it was.
  //
  // Three chases, one at each speed and where the player stops (G-1070): at 4 m/s up to 2 m, 4 jumps,
  // as the straight way by the facade beyond opened and shut at the probe and it swung to the slant
  // and back each time; up to 1.5 and 2.5 m it ran into a recess 3 m deep by (240; -96.5) and back
  // out past the player, 9 to 11 steps towards it. Their median of the jumps against a turn off the
  // planter, one at the facade and one back once it falls away; none runs towards the player.
  it("does not take a way its body does not fit through (seed 17, walker 1002008, 242 jumps before)", () => {
    const chases = [
      { speed: 3.5, stop: 1.5 },
      { speed: 4, stop: 2 },
      { speed: 4.5, stop: 2.5 },
    ];
    const runs = chases.map((chase) => watchEscape(17, 1002008, 0, -2, chase));
    const jumps = runs.map((w) => w.jumps).sort((a, b) => a - b);
    expect(jumps[1]).toBeLessThanOrEqual(3);
    for (const w of runs) {
      expect(w.towards).toBe(0);
      expect(w.gone).toBeGreaterThanOrEqual(FLEE_RADIUS);
    }
  });
});

// Walkers whose turn flipped every step between two ways (G-343): after one step on either the
// other was the one to take. Eight seconds each; jumps of the heading in the last four.
const EVERY_STEP = [
  // At the end of the alley by (309.5; -97.7) the way straight away opened and shut as it moved
  // east and west by 6 cm: its walk led east past the player, the next way west.
  { seed: 43, id: 1002008, dx: 3, dz: 0, was: 234 },
  { seed: 11, id: 1002001, dx: 2, dz: 0, was: 195 },
  { seed: 7, id: 1002001, dx: 2, dz: 0, was: 230 },
  // Pressed against a planter by (288.5; -74.1) the knee-high lines passed over.
  { seed: 3, id: 1002002, dx: 0, dz: -2, was: 213 },
  { seed: 29, id: 1002002, dx: 0, dz: -2, was: 69 },
  // Along a wall by (325.8; -29.3), north and south in turn.
  { seed: 3, id: 1002001, dx: 1, dz: 0, was: 213 },
] as const;

describe("an escape that turns back every step (G-343)", () => {
  for (const { seed, id, dx, dz, was } of EVERY_STEP) {
    it(`stands or runs on instead of turning back and forth (seed ${seed}, walker ${id}, player ${dx}; ${dz} m off, ${was} jumps before)`, () => {
      expect(watchEscape(seed, id, dx, dz, undefined, 480).lateJumps).toBeLessThanOrEqual(4);
    });
  }
});
