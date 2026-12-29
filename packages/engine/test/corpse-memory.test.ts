import { describe, expect, it } from "vitest";
import type { Transform } from "@seki/core";
import { CorpseMemory, REMEMBERED } from "../src/renderer/corpse-memory";
import { figure } from "./stance-rig";

/* G-1169: how many corpses are remembered, and by what they are told apart. */

const at = (x: number, yaw = 0): Transform => ({ position: { x, y: 0, z: 0 }, yaw, pitch: 0, speed: 0, unconscious: true, dead: true });

describe("the corpses remembered (G-1169)", () => {
  it("64 of them: one more and the oldest is forgotten", () => {
    const { rig } = figure("man", 0, "pistol", 0.5);
    const full = (n: number) => {
      const memory = new CorpseMemory();
      for (let i = 0; i < n; i++) memory.keep(rig, at(i), null);
      return memory;
    };
    expect(REMEMBERED).toBe(64);
    expect(full(64).recall(rig, at(0))).not.toBeNull();
    const over = full(65);
    expect(over.recall(rig, at(0))).toBeNull();
    expect(over.recall(rig, at(1))).not.toBeNull();
  });

  it("by its place and its facing, once", () => {
    const { rig } = figure("man", 0, "pistol", 0.5);
    const memory = new CorpseMemory();
    memory.keep(rig, at(2, 0.5), null);
    expect(memory.recall(rig, at(2, 0.6))).toBeNull();
    expect(memory.recall(rig, at(2.1, 0.5))).toBeNull();
    expect(memory.recall(rig, at(2, 0.5))).not.toBeNull();
    expect(memory.recall(rig, at(2, 0.5))).toBeNull();
  });
});
