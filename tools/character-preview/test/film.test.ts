import { describe, expect, it } from "vitest";
import { SEAT, bodyShots, clothShots, doingAt, seatAt } from "../src/film-shots.ts";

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

describe("the film of whole figures, for soft tissue (ADR-0132 E3d)", () => {
  const shots = bodyShots();

  it("shows a walk, a run and a jump from 3 m, the run from 10 m too, in under 20 seconds", () => {
    expect(shots.map((s) => s.name)).toEqual(["chód, z przodu, 3 m", "chód, z boku, 3 m", "bieg, z przodu, 3 m", "bieg, z boku, 3 m", "skok i lądowanie, z boku, 3 m", "bieg, z boku, 10 m"]);
    expect(shots.reduce((sum, s) => sum + s.seconds, 0)).toBeLessThan(20);
    for (const s of shots) expect(s.camera.from[2], s.name).toBe(s.name.endsWith("10 m") ? 10 : 3);
  });

  it("holds the whole figure, feet to crown, also at the top of the jump", () => {
    for (const s of shots) {
      const { from, to, fov } = s.camera;
      const high = Math.max(...Array.from({ length: 61 }, (_, i) => doingAt(s, (i / 60) * s.seconds).at?.[1] ?? 0));
      const axis = Math.atan2(to[1] - from[1], from[2]);
      for (const y of [0, high + 1.7]) expect(Math.abs(Math.atan2(y - from[1], from[2]) - axis), `${s.name}: ${y}`).toBeLessThan(fov / 2);
    }
  });

  it("jumps as the game does: 7 m/s up, 1.2 m high, down again after 0.7 s", () => {
    const shot = shots.find((s) => s.name.startsWith("skok"))!;
    const at = (t: number) => doingAt(shot, 0.3 + t);
    expect([at(0).at, at(0).air]).toEqual([undefined, undefined]);
    expect(at(0.35).at![1]).toBeCloseTo(1.225, 6);
    expect(at(0.35).air).toBeCloseTo(0, 6);
    expect(at(0.1).air).toBeCloseTo(5, 6);
    expect(at(0.69).at![1]).toBeGreaterThan(0);
    expect(at(0.71).at).toBeUndefined();
  });
});
