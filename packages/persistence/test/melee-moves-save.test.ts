import { describe, expect, it } from "vitest";
import { SAVE_SCHEMA_VERSION, type EntitySnapshot, type MeleeSnapshot, type SaveSnapshot } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** A heavy blow, a kick, the button's hold and the sidestep dodge (ADR-0125 4b1): schema v69 and the v68 -> v69 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const MELEE: MeleeSnapshot = {
  phase: "windup",
  timer: 0.2,
  strike: 2,
  combo: 0,
  queued: false,
  stagger: 0,
  stunned: false,
  guard: false,
  parry: 0,
  parryCooldown: 0,
  knock: { x: 0, z: 0, time: 0 },
};
const THUG: EntitySnapshot = { key: "hebi-thug-1", position: { x: 1, y: 0, z: 2 }, yaw: 0, pitch: 0, hp: 90, cooldown: 0, alerted: true, lastKnown: { x: 0, y: 0, z: 0 }, search: 0, lost: 0, melee: MELEE };
const STANCE = { crouched: false, crouch: 0, sprinting: false, aiming: true, aim: 1, holstered: false, reloading: 0, drawing: 0, bloom: 0 };
const PLAYER = { key: "player", position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, hp: 100, cooldown: 0, alerted: false, lastKnown: { x: 0, y: 0, z: 0 }, search: 0, lost: 0 } as EntitySnapshot;

const withMelee = (melee: unknown): SaveSnapshot => snapshot({ entities: [{ ...THUG, melee } as EntitySnapshot] });
const withDodge = (dodge: unknown): SaveSnapshot => snapshot({ entities: [{ ...PLAYER, stance: { ...STANCE, dodge } } as EntitySnapshot] });
const errorOf = (s: SaveSnapshot) => findSchemaError(s as unknown as Record<string, unknown>);

describe("melee moves in the save (v68 to v69, ADR-0125 4b1)", () => {
  it("is schema v69 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(69);
  });

  it("a v68 save loads as it was: no heavy blow, kick or dodge under way", () => {
    expect(MIGRATIONS[68]!({ version: 68, entities: [THUG] })).toEqual({ version: 69, entities: [THUG] });
    const loaded = decodeSave("v68", wrap({ ...snapshot({ entities: [THUG] }), version: 68 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.entities[0]).toEqual(THUG);
    expect(errorOf(loaded)).toBeNull();
  });

  it("keeps a kick, the hold and a dodge through the codec", () => {
    const kick = { ...MELEE, move: "kick", hold: 0.25 };
    expect(decodeSave("slot", encodeSave(withMelee(kick))).entities[0]?.melee).toEqual(kick);
    const dodge = { t: 0.1, dir: { x: 1, z: 0 }, cooldown: 0.7 };
    expect(decodeSave("slot", encodeSave(withDodge(dodge))).entities[0]?.stance?.dodge).toEqual(dodge);
    expect(errorOf(withMelee({ ...MELEE, move: "heavy" }))).toBeNull();
  });

  it("refuses a move, a hold or a dodge that is not one", () => {
    for (const bad of [{ ...MELEE, move: "uppercut" }, { ...MELEE, hold: -0.1 }, { ...MELEE, hold: Number.NaN }]) {
      expect(errorOf(withMelee(bad))).not.toBeNull();
    }
    for (const bad of [{ t: -1, dir: { x: 1, z: 0 }, cooldown: 0 }, { t: 0, cooldown: 0 }, "left"]) {
      expect(errorOf(withDodge(bad))).not.toBeNull();
    }
  });
});
