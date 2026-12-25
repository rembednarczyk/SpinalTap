import { describe, expect, it } from "vitest";
import { clothShots, doingAt } from "../src/film-shots.ts";
import { BODIES } from "../src/sheets.ts";

describe("the film of clothes in movement", () => {
  const shots = clothShots(BODIES.slice(0, 3));

  it("shows every movement from the front and from the side, in a minute", () => {
    const moves = ["stanie", "chód", "bieg", "zwrot", "siad", "kucanie"];
    expect(shots.map((s) => s.name)).toEqual(moves.flatMap((m) => [`${m}, z przodu`, `${m}, z boku`]));
    expect(shots.reduce((sum, s) => sum + s.seconds, 0)).toBeLessThan(60);
    for (const s of shots) expect(Number.isInteger(s.seconds * 30), s.name).toBe(true);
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

  it("keeps three figures side by side in the picture", () => {
    for (const { camera, apart, width, height, name } of shots) {
      const half = (Math.tan(camera.fov / 2) * (camera.from[2] - camera.to[2]) * width) / height;
      expect(half, name).toBeGreaterThan(apart + 0.35);
    }
  });
});
