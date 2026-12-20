import { describe, expect, it } from "vitest";
import { type SightProfile, type Vec3 } from "../../../packages/core/src";
import { type CrewPoint, type Giver, type Sees, type SiteFight, type WalkGrid, approach, approachFindings, seenFromGiver, spawnsInSight, watcherSees } from "./contract-sites";

/**
 * The measures of `contract-spawn-in-sight`, `contract-no-quiet-way` and `contract-no-loud-front`
 * (ADR-0110, G-1014) on worlds drawn here: open ground, a wall on a line, a low wall, corridors.
 */

const p = (x: number, z: number, y = 0): Vec3 => ({ x, y, z });
const HEBI: SightProfile = { sight: 17, cone: 1.2, crouchSight: 0.5, near: 2, suspicionRate: 0.67 };
const open: Sees = () => true;

/** A wall across x = `x` from z0 to z1, `top` m high: a line crossing it under its top is blocked. */
const wall = (x: number, z0: number, z1: number, top = Infinity): Sees => (a, b) => {
  if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) return true;
  const t = (x - a.x) / (b.x - a.x);
  const z = a.z + (b.z - a.z) * t;
  const y = a.y + (b.y - a.y) * t;
  return !(z >= z0 && z <= z1 && y < top);
};
/** The same wall across z = `z`, the whole width. */
const wallZ = (z: number, top: number): Sees => (a, b) => wall(z, -Infinity, Infinity, top)({ ...a, x: a.z, z: a.x }, { ...b, x: b.z, z: b.x });

describe("rule 1: a crew out of sight of the giver and away from them (contract-spawn-in-sight)", () => {
  const giver: Giver = { id: "hana", at: p(0, 0), spots: [p(0, 1.5)] };
  const crew = (x: number, z: number, y = 0): CrewPoint => ({ site: "s", role: "crew 0", at: p(x, z, y) });
  const find = (c: CrewPoint, sees: Sees) => spawnsInSight([c], () => giver, (k, g) => seenFromGiver(k, g, sees));

  it("finds a crew 9.4 and 24 m off on the same level behind a wall, and none 26 m off behind it", () => {
    expect(find(crew(9.4, 0), wall(5, -50, 50))).toEqual([{ at: "9.4,0.0", what: "s crew 0: 9.4 m from hana across, 0.0 m up" }]);
    expect(find(crew(24, 0), wall(5, -50, 50))).toHaveLength(1);
    expect(find(crew(26, 0), wall(5, -50, 50))).toEqual([]);
  });

  it("finds a crew in sight however far, and none a storey under the giver out of sight", () => {
    expect(find(crew(60, 0), open)[0]?.what).toBe("s crew 0: 60.0 m from hana across, 0.0 m up, seen from the giver");
    expect(find(crew(10, 0, -3), wall(5, -50, 50))).toEqual([]);
    expect(find(crew(10, 0, -2.8), wall(5, -50, 50))).toHaveLength(1);
  });

  it("sees the crew's head over a wall that hides its chest", () => {
    expect(find(crew(40, 0), wall(20, -50, 50, 1.5))).toHaveLength(1);
    expect(find(crew(40, 0), wall(20, -50, 50, 1.7))).toEqual([]);
  });
});

describe("a guard's sight (enemySees, unalerted)", () => {
  const guard = { at: p(0, 0), yaw: 0, vision: HEBI };
  it("sees in its cone out to its range standing and half of it crouched, and anyone standing within near", () => {
    expect(watcherSees(guard, p(0, 16), false, open)).toBe(true);
    expect(watcherSees(guard, p(0, 16), true, open)).toBe(false);
    expect(watcherSees(guard, p(0, 8), true, open)).toBe(true);
    expect(watcherSees(guard, p(0, -1.5), false, open)).toBe(true);
    expect(watcherSees(guard, p(0, -1.5), true, open)).toBe(false);
    expect(watcherSees(guard, p(0, -5), false, open)).toBe(false);
    expect(watcherSees(guard, p(0, 8), true, wall(-1, -50, 50))).toBe(true);
    expect(watcherSees(guard, p(-0.5, 8), true, wall(-0.2, -50, 50))).toBe(false);
  });
});

/**
 * A grid of 1 m cells `w` by `h` with the origin at cell (0, 0), open where `walk` says, every
 * straight neighbour a step; the feet on the cell's corner.
 */
const grid = (w: number, h: number, walk: (x: number, z: number) => boolean, stairs: readonly [number, number][] = []): WalkGrid & { cell: (x: number, z: number) => number } => {
  const cell = (x: number, z: number) => z * w + x;
  const ok = (x: number, z: number) => x >= 0 && z >= 0 && x < w && z < h && walk(x, z);
  return {
    size: w * h,
    cell,
    feet: (c) => (ok(c % w, Math.floor(c / w)) ? p(c % w, Math.floor(c / w)) : null),
    from: (c) => {
      const [x, z] = [c % w, Math.floor(c / w)];
      return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([dx, dz]) => ok(x + dx, z + dz)).map(([dx, dz]) => cell(x + dx, z + dz));
    },
    stairs: new Set(stairs.map(([x, z]) => cell(x, z))),
  };
};

describe("rule 4: a quiet way and a front (contract-no-quiet-way, contract-no-loud-front)", () => {
  // A crew of one at (30, 30) looking south (yaw π: towards -z) over a field 61 m a side.
  const field = grid(61, 61, () => true);
  const fight = (goal: readonly number[], yaw = Math.PI): SiteFight => ({ site: "s", centre: p(30, 30), watchers: [{ at: p(30, 30), yaw, vision: HEBI }], goal });

  it("finds a quiet way from behind the guard and a front with no cover missing", () => {
    const a = approach(fight([field.cell(30, 33)]), field, open);
    expect(a.quiet).toBe(true);
    expect(a.goalUnseen).toBe(1);
    expect(a.front).toBeNull();
    expect(approachFindings(fight([field.cell(30, 33)]), a).loud[0]?.what).toBe("s: no front with cover and the crew in sight 15-30 m off, the crew's centre 30.0,30.0");
  });

  it("finds no quiet way to a goal in the guard's cone", () => {
    const f = fight([field.cell(30, 25)]);
    const a = approach(f, field, open);
    expect(a).toMatchObject({ quiet: false, goalUnseen: 0 });
    expect(approachFindings(f, a).quiet).toEqual([{ at: "s", what: "s: no way in unseen crouched (0 of 1 goal cells out of the cones), the crew's centre 30.0,30.0" }]);
  });

  it("finds no quiet way along a corridor the guard looks down, and one by a stair behind it", () => {
    // A corridor x 29..31 from z 0 to 30: the only way to the goal, behind the guard's back the corridor is shut.
    const corridor = grid(61, 61, (x, z) => x >= 29 && x <= 31 && z <= 30);
    expect(approach(fight([corridor.cell(30, 30)], Math.PI), corridor, open).quiet).toBe(false);
    expect(approach(fight([corridor.cell(30, 29)], 0), corridor, open).quiet).toBe(true);
    // Looking south down the corridor: in by a stair beside him, out of his cone.
    const stair = grid(61, 61, (x, z) => x >= 29 && x <= 31 && z <= 30, [[29, 30]]);
    expect(approach(fight([stair.cell(31, 30)], Math.PI), stair, open).quiet).toBe(true);
  });

  it("finds a front behind a low wall 18 m off: the crew in sight standing over it, cover crouched under it", () => {
    const f = fight([field.cell(30, 33)]);
    const low = wallZ(12, 1.3);
    const front = approach(f, field, low).front;
    expect(front).not.toBeNull();
    expect(front!.z).toBeLessThan(12);
    expect(approach(f, field, wallZ(12, 1.7)).front).toBeNull();
  });

  it("finds no front behind a low wall 13-14 m off: too near the crew", () => {
    // A strip x 28..32 from z 16 on: behind the low wall at z 17.5 only its cells 13-14.2 m off the crew.
    const near = grid(61, 61, (x, z) => x >= 28 && x <= 32 && z >= 16);
    expect(approach(fight([near.cell(30, 33)]), near, wallZ(17.5, 1.3)).front).toBeNull();
    expect(approach(fight([near.cell(30, 33)]), near, wallZ(17.5, 1.3), 1).front).toBeNull();
  });
});
