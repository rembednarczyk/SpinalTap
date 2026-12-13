import { describe, expect, it } from "vitest";
import { EMPTY_LOOT, type LootContainer, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** A dead enemy's loot in its body (ADR-0119 E3, part 2): schema v62 and the v61 -> v62 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const IN_BODY: LootContainer = {
  key: "loot:guard",
  position: { x: 391.9, y: -0.2, z: -30.6 },
  chunk: "krakowskie-2-0",
  expiresAtTick: 18068,
  lines: [{ kind: "eddies", qty: 40 }],
  body: "guard",
};

const withLoot = (containers: readonly unknown[]) => {
  const s = snapshot();
  return { ...s, domain: { ...s.domain, loot: { ...EMPTY_LOOT, containers } } } as typeof s;
};

describe("a dead enemy's loot in its body in the save (v61 to v62, ADR-0119 E3)", () => {
  it("is schema v62 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(62);
  });

  it("a v61 save changes only the version: its loot lies in bags on the ground", () => {
    const old = { version: 61, tick: 5, entities: [] };
    expect(MIGRATIONS[61]!(old)).toEqual({ ...old, version: 62 });
    const loaded = decodeSave("v61", wrap({ ...snapshot(), version: 61 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
  });

  it("keeps it through the codec, in its body still", () => {
    expect(decodeSave("slot", encodeSave(withLoot([IN_BODY]))).domain.loot.containers).toEqual([IN_BODY]);
  });

  it("refuses a body that is not a key", () => {
    const errorOf = (containers: readonly unknown[]): string | null => findSchemaError(withLoot(containers) as unknown as Record<string, unknown>);
    expect(errorOf([{ ...IN_BODY, body: 7 }])).toBe("loot container");
    expect(errorOf([{ ...IN_BODY, body: "" }])).toBe("loot container");
    expect(errorOf([IN_BODY])).toBeNull();
  });
});
