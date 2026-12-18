import { describe, expect, it } from "vitest";
import { SAVE_SCHEMA_VERSION, type EntitySnapshot, type SaveSnapshot } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** A gunner's fight from cover (ADR-0089 stage 7a): schema v68 and the v67 -> v68 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const GUNNER: EntitySnapshot = {
  key: "w3-wave-1",
  position: { x: 2520, y: -28.6, z: 409.3 },
  yaw: 0,
  pitch: 0,
  hp: 120,
  cooldown: 0,
  alerted: true,
  lastKnown: { x: 2537, y: -28.6, z: 414.5 },
  search: 0,
  lost: 0,
  tactic: { shots: 3, side: 1, stride: 0, rest: 0.8 },
};
const inCover = (cover: unknown): SaveSnapshot =>
  snapshot({ entities: [{ ...GUNNER, tactic: { ...GUNNER.tactic!, cover } } as EntitySnapshot] });
const errorOf = (cover: unknown) => findSchemaError(inCover(cover) as unknown as Record<string, unknown>);

describe("a gunner's fight from cover in the save (v67 to v68, ADR-0089 stage 7a)", () => {
  it("is schema v68 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(68);
  });

  it("a v67 save loads as it was: its gunners fight in the open", () => {
    expect(MIGRATIONS[67]!({ version: 67, entities: [GUNNER] })).toEqual({ version: 68, entities: [GUNNER] });
    const loaded = decodeSave("v67", wrap({ ...snapshot({ entities: [GUNNER] }), version: 67 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.entities[0]).toEqual(GUNNER);
    expect(findSchemaError(loaded as unknown as Record<string, unknown>)).toBeNull();
  });

  it("keeps the point, the phase, the seconds and the crouch through the codec", () => {
    const cover = { point: "w3-l1-2520", phase: "hide", timer: 0.9, crouch: 0.6 };
    expect(decodeSave("slot", encodeSave(inCover(cover))).entities[0]?.tactic?.cover).toEqual(cover);
    expect(errorOf({ phase: "wait", timer: 2, crouch: 0 })).toBeNull();
  });

  it("refuses a cover state that is not one", () => {
    const good = { point: "w3-l1-2520", phase: "peek", timer: 0, crouch: 0 };
    for (const bad of [
      { ...good, phase: "flank" },
      { ...good, point: undefined },
      { ...good, point: "" },
      { ...good, phase: "wait" },
      { ...good, timer: -1 },
      { ...good, crouch: 1.5 },
      { ...good, crouch: Number.NaN },
      "hide",
    ]) {
      expect(errorOf(bad), JSON.stringify(bad)).toBe("entity w3-wave-1 tactic");
    }
  });
});
