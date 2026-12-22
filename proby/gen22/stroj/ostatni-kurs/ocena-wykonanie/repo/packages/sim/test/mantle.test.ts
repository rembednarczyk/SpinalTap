import { describe, expect, it } from "vitest";
import { MANTLE_TIME, Simulation, aabbFromCenter } from "../src";
import { STREET_START, collect, input, run, teleportPlayer } from "./helpers";

/** Open ground on Plac Litewski (ADR-0045): the tests below measure from its corner here. */
const O = STREET_START;

/** A wall of the given height across the square ahead (north) of the player, its face 0.7 m away. */
const withWall = (height: number, roofOver = false) => {
  const sim = Simulation.create({ seed: 1 });
  const add = (id: number, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) =>
    sim.world.add({ id, position: { x: cx, y: cy, z: cz }, prevPosition: { x: cx, y: cy, z: cz }, yaw: 0, prevYaw: 0, pitch: 0, solid: aabbFromCenter({ x: cx, y: cy, z: cz }, { x: sx, y: sy, z: sz }) });
  add(90001, O.x, O.y + height / 2, O.z + 1.7, 3, height, 2);
  // A slab right over the wall top: no room to stand there.
  if (roofOver) add(90002, O.x, O.y + height + 1, O.z + 1.7, 3, 0.2, 2);
  teleportPlayer(sim, O, 0);
  run(sim, 1);
  return sim;
};

/** The player's position from the corner: y above the square, z north of where it started. */
const pos = (sim: Simulation) => {
  const p = sim.player()!.position;
  return { x: p.x - O.x, y: p.y - O.y, z: p.z - O.z + 13.3 };
};

describe("mantle (ADR-0021 addendum)", () => {
  it("pulls up onto a wall caught at the top of a jump and stands on it", () => {
    const sim = withWall(2.2);
    const mantles = collect<{ at: { y: number } }>(sim, "Mantled");
    sim.step(input({ jump: true, moveZ: 1 }));
    run(sim, 60, input({ moveZ: 1 }));
    expect(mantles).toHaveLength(1);
    expect(mantles[0]!.at.y - O.y).toBeCloseTo(2.2, 5);
    expect(pos(sim).y).toBeCloseTo(2.2, 5);
    expect(pos(sim).z).toBeGreaterThan(14);
    expect(sim.player()!.mantle).toBeUndefined();
  });

  it("takes about MANTLE_TIME and allows no jump or shot meanwhile", () => {
    const sim = withWall(1.6);
    sim.step(input({ jump: true, moveZ: 1 }));
    let steps = 0;
    for (let i = 0; i < 30 && !sim.player()!.mantle; i++) sim.step(input({ moveZ: 1 }));
    expect(sim.player()!.mantle).toBeDefined();
    const shots = collect(sim, "ShotFired");
    let shotsWhileHanging = 0;
    while (sim.player()!.mantle && steps < 120) {
      sim.step(input({ moveZ: 1, jump: true, fire: true }));
      steps++;
      if (sim.player()!.mantle) shotsWhileHanging = shots.length;
    }
    expect(steps * (1 / 60)).toBeCloseTo(MANTLE_TIME, 1);
    expect(shotsWhileHanging).toBe(0);
    expect(sim.player()!.fall).toBeUndefined();
  });

  it("does not catch a wall out of reach, one without room on top, or without pushing into it", () => {
    const high = withWall(3.4);
    high.step(input({ jump: true, moveZ: 1 }));
    run(high, 60, input({ moveZ: 1 }));
    expect(pos(high).y).toBeCloseTo(0, 1);

    const roofed = withWall(2, true);
    roofed.step(input({ jump: true, moveZ: 1 }));
    run(roofed, 60, input({ moveZ: 1 }));
    expect(pos(roofed).y).toBeCloseTo(0, 1);

    const still = withWall(1.6);
    still.step(input({ jump: true }));
    run(still, 60);
    // Back on the square, which falls a few millimetres along a step of the jump.
    expect(pos(still).y).toBeCloseTo(0, 1);
  });

  // G-1076: the hands catch a plinth, but a wall stands on it by its edge (a pavilion on its base,
  // its outer wall at the base's edge): the pull-up ended past the wall, in the pavilion's body, and
  // the push-out from there took her through the thin wall of a stair house beside it.
  for (const [what, body] of [
    ["a thin wall", false],
    ["a solid body", true],
  ] as const) {
    it(`does not pull her up through ${what} standing on the ledge (G-1076)`, () => {
      const sim = withWall(0.8);
      const add = (id: number, z0: number, z1: number) => {
        const c = { x: O.x, y: O.y + 0.75 + 1.25, z: (z0 + z1) / 2 };
        sim.world.add({ id, position: c, prevPosition: c, yaw: 0, prevYaw: 0, pitch: 0, solid: aabbFromCenter(c, { x: 3, y: 2.5, z: z1 - z0 }) });
      };
      // The plinth's face is 0.7 m north; the wall on it 0.15 m in, 0.2 m thick, or a body from there on.
      const face = O.z + 0.7;
      add(90003, face + 0.15, body ? face + 2 : face + 0.35);
      const mantles = collect(sim, "Mantled");
      sim.step(input({ jump: true, moveZ: 1 }));
      let deepest = -Infinity;
      for (let i = 0; i < 90; i++) {
        sim.step(input({ moveZ: 1, jump: i % 30 === 29 }));
        deepest = Math.max(deepest, sim.player()!.position.z - face);
      }
      expect(mantles).toHaveLength(0);
      expect(deepest).toBeLessThan(0.15);
    });
  }

  // G-1076 too: the ledge between two walls standing on it, closer than her body is wide (a wall
  // on a plinth's edge closing on a stair house's beside it); the pull-up ended in the slot and the
  // push-out squeezed her through one of the walls.
  it("does not pull her up into a slot on the ledge narrower than her body (G-1076)", () => {
    const sim = withWall(0.8);
    const face = O.z + 0.7;
    for (const [id, x0] of [
      [90004, O.x - 0.4],
      [90005, O.x + 0.2],
    ] as const) {
      const c = { x: x0 + 0.1, y: O.y + 0.75 + 1.25, z: face + 0.75 };
      sim.world.add({ id, position: c, prevPosition: c, yaw: 0, prevYaw: 0, pitch: 0, solid: aabbFromCenter(c, { x: 0.2, y: 2.5, z: 1.5 }) });
    }
    const mantles = collect(sim, "Mantled");
    sim.step(input({ jump: true, moveZ: 1 }));
    // In a wall, or on the ledge past one.
    let through = false;
    for (let i = 0; i < 120; i++) {
      sim.step(input({ moveZ: 1, jump: i % 30 === 29 }));
      const p = sim.player()!.position;
      if (p.z > face && Math.abs(p.x - O.x) >= 0.2) through = true;
    }
    expect(through).toBe(false);
    expect(mantles).toHaveLength(0);
  });

  // G-1079: run at a slant into a corner, a wall rising beside the ledge, the point ahead of her
  // landed in that wall (or, a thin one, past it) and no pull-up came, though her side had room.
  for (const thick of [0.2, 0.1]) {
    it(`pulls her up at a corner run into at a slant, on her side of a side wall ${thick} m thick (G-1079)`, () => {
      const sim = withWall(1.6);
      const face = O.z + 0.7;
      const side = O.x + 0.15;
      const c = { x: side + thick / 2, y: O.y + 1.75, z: O.z + 0.6 };
      sim.world.add({ id: 90007, position: c, prevPosition: c, yaw: 0, prevYaw: 0, pitch: 0, solid: aabbFromCenter(c, { x: thick, y: 3.5, z: 4.2 }) });
      teleportPlayer(sim, { ...O, x: side - 0.38 }, 0.7);
      run(sim, 1);
      const mantles = collect(sim, "Mantled");
      sim.step(input({ jump: true, moveZ: 1 }));
      let past = -Infinity;
      for (let i = 0; i < 60; i++) {
        sim.step(input({ moveZ: 1 }));
        past = Math.max(past, sim.player()!.position.x - side);
      }
      expect(mantles).toHaveLength(1);
      expect(pos(sim).y).toBeCloseTo(1.6, 5);
      expect(sim.player()!.position.z - face).toBeGreaterThan(0.3);
      // Never in the side wall or past it.
      expect(past).toBeLessThan(-0.3);
    });
  }

  it("still pulls her up onto a ledge as deep as she is wide, a wall at its back (G-1076)", () => {
    const sim = withWall(1.6);
    const face = O.z + 0.7;
    const c = { x: O.x, y: O.y + 1.55 + 1.25, z: face + 0.8 + 0.1 };
    sim.world.add({ id: 90006, position: c, prevPosition: c, yaw: 0, prevYaw: 0, pitch: 0, solid: aabbFromCenter(c, { x: 3, y: 2.5, z: 0.2 }) });
    const mantles = collect(sim, "Mantled");
    sim.step(input({ jump: true, moveZ: 1 }));
    run(sim, 60, input({ moveZ: 1 }));
    expect(mantles).toHaveLength(1);
    expect(pos(sim).y).toBeCloseTo(1.6, 5);
    // On the ledge, off the wall behind it.
    expect(sim.player()!.position.z - face).toBeGreaterThan(0.3);
    expect(sim.player()!.position.z - face).toBeLessThan(0.8 - 0.37);
  });

  // G-1080: a fence 1.2 m high on the ledge's edge with a gap narrower than her body (0.76 m). Run at
  // a slant, her centre's way went through the gap, and the pull-up took her body into the fence on
  // both sides of it, up to 0.35 m; a gap wider than she is, run into square, still lets her up.
  const withFence = (gap: number) => {
    const sim = withWall(1.6);
    const face = O.z + 0.7;
    const posts: { x0: number; x1: number }[] = [
      { x0: O.x - 1.5, x1: O.x - gap / 2 },
      { x0: O.x + gap / 2, x1: O.x + 1.5 },
    ];
    posts.forEach(({ x0, x1 }, i) => {
      const c = { x: (x0 + x1) / 2, y: O.y + 1.6 + 0.6, z: face + 0.05 };
      sim.world.add({ id: 90010 + i, position: c, prevPosition: c, yaw: 0, prevYaw: 0, pitch: 0, solid: aabbFromCenter(c, { x: x1 - x0, y: 1.2, z: 0.1 }) });
    });
    // How deep her body went into the fence, standing below its top.
    const depth = (): number => {
      const p = sim.player()!.position;
      if (p.y - O.y > 1.6 + 1.2 - 0.45) return 0;
      const d = Math.min(...posts.map(({ x0, x1 }) => Math.hypot(p.x - Math.max(x0, Math.min(p.x, x1)), p.z - Math.max(face, Math.min(p.z, face + 0.1)))));
      return sim.player()!.body!.radius - d;
    };
    return { sim, depth };
  };

  for (const [gap, yaw] of [
    [0.4, 0.35],
    [0.6, 0.35],
    [0.6, -0.35],
  ] as const) {
    it(`does not pull her through a gap of ${gap} m in a fence on the edge, run at ${yaw} rad (G-1080)`, () => {
      const { sim, depth } = withFence(gap);
      teleportPlayer(sim, O, yaw);
      run(sim, 1);
      sim.step(input({ jump: true, moveZ: 1 }));
      let deepest = -Infinity;
      for (let i = 0; i < 90; i++) {
        sim.step(input({ moveZ: 1, jump: i % 30 === 29 }));
        deepest = Math.max(deepest, depth());
      }
      expect(deepest).toBeLessThan(0.01);
      expect(pos(sim).y).toBeLessThan(1);
    });
  }

  it("still pulls her up through a gap in a fence wider than she is, run into square (G-1080)", () => {
    const { sim, depth } = withFence(0.9);
    const mantles = collect(sim, "Mantled");
    sim.step(input({ jump: true, moveZ: 1 }));
    let deepest = -Infinity;
    for (let i = 0; i < 60; i++) {
      sim.step(input({ moveZ: 1 }));
      deepest = Math.max(deepest, depth());
    }
    expect(mantles).toHaveLength(1);
    expect(pos(sim).y).toBeCloseTo(1.6, 5);
    expect(deepest).toBeLessThan(0.01);
  });
});
