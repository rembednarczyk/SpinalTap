import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type AudioPort, EMPTY_INPUT, type InputFrame, VEHICLE_SIZE } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { PARKED_CARS } from "@seki/sim";
import { parseCityProps } from "@seki/engine";
import { GameSession } from "../src/game-session";
import { FakeRender, teleport } from "./story-helpers";

/**
 * The Datsun 240K GT on a body of its own (the user's decision of 4.12, ADR-0058): she walks into a parked Datsun's
 * side and stops at its drawn flank, the real car's 1.63 m, not the sedan's 1.82 m it was drawn and solid at before.
 * Headless (ADR-0046): the simulation's solid against the widest the look's file draws it.
 */

const audio: AudioPort = { play() {}, stopAll() {} };
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
const fileOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

/** Her body's radius (the simulation's `BODY_RADIUS`): she stops this far off a solid. */
const RADIUS = 0.38;

/** Half the widest the look draws (its fender mirrors, 0.85-1 m up): its file's model, centred, fitted to its body as the engine does. */
const drawnHalf = (): number => {
  const m = parseCityProps(fileOf("vehicles/veh-datsun.glb")).models.get("veh-datsun")!;
  let half = 0;
  for (let v = 0; v < m.positions.length; v += 3) half = Math.max(half, Math.abs(m.positions[v]!));
  return (half * VEHICLE_SIZE.datsun.width) / m.size.x;
};

describe("a parked Datsun's side (4.12)", () => {
  it("stops her at its drawn flank, the real car's width", () => {
    type Parked = (typeof PARKED_CARS)[number];
    // Her side of it: the driver's, 1.2 m off its flank, clear of the other cars.
    const out = (c: Parked) => VEHICLE_SIZE[c.model].width / 2 + 1.2;
    const stand = (c: Parked) => ({ x: c.x - Math.cos(c.yaw) * out(c), z: c.z + Math.sin(c.yaw) * out(c) });
    const clear = (c: Parked) => PARKED_CARS.every((o) => o === c || Math.hypot(o.x - stand(c).x, o.z - stand(c).z) > 3.5);
    const near = (c: Parked) => Math.hypot(c.x - 400, c.z + 97);
    const car = PARKED_CARS.filter((c) => c.model === "datsun" && clear(c)).sort((a, b) => near(a) - near(b))[0];
    expect(car, "a parked Datsun with room at its side").toBeDefined();
    const session = new GameSession({ render: new FakeRender(), audio, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => 3, now: () => new Date(2026, 11, 4), traffic: "off" });
    session.newGame();
    const at = stand(car!);
    // Facing it: its flank square ahead of her.
    teleport(session, at.x, at.z, car!.yaw + Math.PI / 2, 0, car!.y + 0.05);
    for (let i = 0; i < 150; i++) session.step(press({ moveZ: 1 }));
    const p = session.sim.player()!.position;
    // How far off its axis she stops, across it, less her radius.
    const across = Math.abs((p.x - car!.x) * Math.cos(car!.yaw) - (p.z - car!.z) * Math.sin(car!.yaw)) - RADIUS;
    expect(across).toBeGreaterThan(VEHICLE_SIZE.datsun.width / 2 - 0.03);
    expect(across).toBeLessThan(VEHICLE_SIZE.datsun.width / 2 + 0.03);
    // Where the look's widest point shows, not 9 cm (the sedan's 1.82 m) out past it.
    expect(Math.abs(across - drawnHalf())).toBeLessThan(0.03);
  });
});
