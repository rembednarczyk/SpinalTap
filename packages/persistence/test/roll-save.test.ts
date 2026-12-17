import { describe, expect, it } from "vitest";
import { type EntitySnapshot, SAVE_SCHEMA_VERSION, type StanceSnapshot } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** The dodge roll in the save (ADR-0126): schema v63 and the v62 -> v63 migration. */

const STANCE: StanceSnapshot = { crouched: true, crouch: 1, sprinting: false, aiming: false, aim: 0, holstered: false, reloading: 0, drawing: 0, bloom: 0 };
const ROLL = { t: 0.25, dir: { x: 0.6, z: 0.8 }, cooldown: 1.25 };
const PLAYER: EntitySnapshot = { key: "player", position: { x: 10, y: 0, z: 20 }, yaw: 0.6, pitch: 0, hp: 100, cooldown: 0, alerted: false, stance: { ...STANCE, roll: ROLL } };

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};
const errorOf = (...entities: EntitySnapshot[]) => findSchemaError(snapshot({ entities }) as unknown as Record<string, unknown>);

describe("the dodge roll in the save (v62 to v63, ADR-0126)", () => {
  it("is schema v63 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(63);
  });

  it("a v62 save changes only the version: it loads without a roll", () => {
    const old = { version: 62, tick: 5, entities: [{ ...PLAYER, stance: STANCE }] };
    expect(MIGRATIONS[62]!(old)).toEqual({ ...old, version: 63 });
    const loaded = decodeSave("v62", wrap({ ...snapshot(), version: 62 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(findSchemaError(loaded as unknown as Record<string, unknown>)).toBeNull();
  });

  it("keeps the roll through the codec, under way and in its cooldown", () => {
    for (const roll of [ROLL, { ...ROLL, t: 0.9, cooldown: 0.4 }]) {
      const entities = [{ ...PLAYER, stance: { ...STANCE, roll } }];
      expect(errorOf(...entities)).toBeNull();
      expect(decodeSave("slot", encodeSave(snapshot({ entities }))).entities).toEqual(entities);
    }
  });

  it("refuses a roll that is not one", () => {
    const bad: unknown[] = [{ ...ROLL, t: -0.1 }, { ...ROLL, cooldown: Number.NaN }, { ...ROLL, dir: { x: 1 } }, { t: 0.1, cooldown: 1 }, null];
    for (const roll of bad) expect(errorOf({ ...PLAYER, stance: { ...STANCE, roll: roll as StanceSnapshot["roll"] } })).toBe("entity player stance");
  });
});
