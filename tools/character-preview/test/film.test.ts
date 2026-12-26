import { describe, expect, it } from "vitest";
import type { CharacterRig } from "../../../packages/engine/src/renderer/characters.ts";
import { figureSeed } from "../../../packages/engine/src/renderer/clips/pose-lay.ts";
import { ALIKE, clothShots, doingAt } from "../src/film-shots.ts";
import { BODIES } from "../src/sheets.ts";

describe("the film of clothes in movement", () => {
  const shots = clothShots(BODIES.slice(0, 3));

  it("shows every movement from the front and from the side, in a minute", () => {
    const moves = ["stanie", "chód", "bieg", "zwrot", "siad", "kucanie"];
    expect(shots.map((s) => s.name)).toEqual([...moves.flatMap((m) => [`${m}, z przodu`, `${m}, z boku`]), "bieg, z przodu, zamiana miejsc"]);
    expect(shots.reduce((sum, s) => sum + s.seconds, 0)).toBeLessThan(60);
    for (const s of shots) expect(Number.isInteger(s.seconds * 30), s.name).toBe(true);
  });

  it("shows the run once more with the places changed", () => {
    const [first, again] = [shots[4]!, shots.at(-1)!];
    expect(again).toEqual({ ...first, name: again.name, who: [...first.who].reverse() });
    expect(again.who).not.toEqual(first.who);
    expect(clothShots(BODIES.slice(0, 1))).toHaveLength(12);
  });

  it("does each thing from its second on, and turns back to where he stood", () => {
    const shot = { yaw: 1, doing: [{ from: 0.5, stance: { speed: 2 }, turn: { by: 3, in: 0.5 } }, { from: 2, stance: { crouch: 1 }, turn: { by: -3, in: 0.5 } }] };
    expect(doingAt(shot, 0.49)).toEqual({ yaw: 1 });
    expect(doingAt(shot, 0.5)).toEqual({ speed: 2, yaw: 1 });
    expect(doingAt(shot, 0.75)).toEqual({ speed: 2, yaw: 2.5 });
    expect(doingAt(shot, 1.9)).toEqual({ speed: 2, yaw: 4 });
    expect(doingAt(shot, 2.25)).toEqual({ crouch: 1, yaw: 2.5 });
    expect(doingAt(shot, 9)).toEqual({ crouch: 1, yaw: 1 });
  });

  it("gives everyone the same idle at the same moment of it", () => {
    const seeds = ALIKE.map((n) => figureSeed({ root: { name: `e${n}` } } as CharacterRig));
    expect(ALIKE.length).toBe(BODIES.length);
    expect(new Set(seeds.map((s) => Math.floor(s * 5))).size).toBe(1);
    // A clip takes some ten seconds.
    expect(Math.max(...seeds) - Math.min(...seeds)).toBeLessThan(0.0001);
  });

  it("keeps three figures side by side in the picture", () => {
    for (const { camera, apart, width, height, name } of shots) {
      const half = (Math.tan(camera.fov / 2) * (camera.from[2] - camera.to[2]) * width) / height;
      expect(half, name).toBeGreaterThan(apart + 0.35);
    }
  });
});
