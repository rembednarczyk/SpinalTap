import { describe, expect, it } from "vitest";
import { SEAT, clothShots, doingAt, seatAt } from "../src/film-shots.ts";

describe("the film of clothes in movement", () => {
  const shots = clothShots();

  it("shows every movement from the front and from the side, and the gaits from behind, in a minute", () => {
    const moves = ["stanie", "chód", "bieg", "zwrot", "siad", "kucanie"];
    expect(shots.map((s) => s.name)).toEqual([...moves.flatMap((m) => [`${m}, z przodu`, `${m}, z boku`]), ...["chód", "bieg"].flatMap((m) => [`${m}, od tyłu`, `${m}, ze skosa`])]);
    expect(shots.reduce((sum, s) => sum + s.seconds, 0)).toBeLessThan(60);
    for (const s of shots) expect(Number.isInteger(s.seconds * 30), s.name).toBe(true);
  });

  it("looks straight at the one figure of a picture and holds him whole across", () => {
    for (const { camera, width, height, name } of shots) {
      // Straight on; at the side of the crouch before him, where the raised knee was cut off.
      const ahead = name === "kucanie, z boku" ? 0.15 : 0;
      expect([camera.from[0], camera.to[0]], name).toEqual([ahead, ahead]);
      // A thigh that stands out before him ends 65 cm from where he stood.
      expect(((Math.tan(camera.fov / 2) * camera.from[2]) * width) / height, name).toBeGreaterThan(0.5);
      expect(width % 2, name).toBe(0);
    }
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

  it("puts the box behind his back, whichever way he faces, and only where he sits", () => {
    expect(shots.filter((s) => s.seat).map((s) => s.name)).toEqual(["siad, z przodu", "siad, z boku"]);
    const [front, side] = [seatAt(0), seatAt(Math.PI / 2)].map((p) => p.map((v) => Math.round(v * 1000) / 1000 + 0));
    expect(front).toEqual([0, 0.265, -0.3]);
    expect(side).toEqual([-0.3, 0.265, 0]);
    expect(SEAT.size.y).toBeLessThan(0.54); // the hips come down to 0.53 m
  });
});
