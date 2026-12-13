import { describe, expect, it } from "vitest";
import { EMPTY_LOOT, type LootContainer, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** The weapon a dead enemy let fall, a container of its own (ADR-0119 E3): schema v61 and the v60 -> v61 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const WEAPON: LootContainer = {
  key: "weapon:guard",
  position: { x: 391.9, y: -0.2, z: -30.6 },
  chunk: "krakowskie-2-0",
  expiresAtTick: 18068,
  lines: [{ kind: "item", item: "hebi_smg", rarity: "common", level: 1, qty: 1 }],
  style: "weapon",
};

const withLoot = (containers: readonly unknown[]) => {
  const s = snapshot();
  return { ...s, domain: { ...s.domain, loot: { ...EMPTY_LOOT, containers } } } as typeof s;
};

describe("a fallen weapon in the save (v60 to v61, ADR-0119 E3)", () => {
  it("is schema v61 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(61);
  });

  it("a v60 save changes only the version: its fallen weapons were only drawn, none is a container", () => {
    const old = { version: 60, tick: 5, entities: [] };
    expect(MIGRATIONS[60]!(old)).toEqual({ ...old, version: 61 });
    const loaded = decodeSave("v60", wrap({ ...snapshot(), version: 60 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
  });

  it("keeps it through the codec, a weapon still", () => {
    const save = withLoot([WEAPON]);
    expect(decodeSave("slot", encodeSave(save)).domain.loot.containers).toEqual([WEAPON]);
  });

  it("refuses a container of a style it does not know", () => {
    const errorOf = (containers: readonly unknown[]): string | null => findSchemaError(withLoot(containers) as unknown as Record<string, unknown>);
    expect(errorOf([{ ...WEAPON, style: "crate" }])).toBe("loot container");
    expect(errorOf([WEAPON])).toBeNull();
  });
});
