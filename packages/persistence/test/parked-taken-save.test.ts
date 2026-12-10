import { describe, expect, it } from "vitest";
import { SAVE_SCHEMA_VERSION, createDomainState } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, migrate } from "../src";
import { V57_PARKED_PLACES } from "../src/parked-taken-places";
import { snapshot, v1Payload } from "./fixtures";

/**
 * A taken parked car's flag by its place (G-978, ADR-0115 "Wykonanie (v58)"): schema v58 and the
 * v57 -> v58 migration. The saves of 21.11-26.11 name it by its index in the city's list of that
 * day, and only the car park on Plac Zamkowy (indices 0-25) stood at the same index in every list
 * of those days; any other index is dropped, not guessed.
 */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

/** Three cars of the frozen table, spelled out here so a shifted table fails: the rows' first, the middle row's first, the last. */
const FIRST = "parked-taken:733.0,217.0";
const MIDDLE = "parked-taken:739.0,233.2";
const LAST = "parked-taken:751.0,265.6";
/** A car named by place, as v53 wrote since #1058 (26.11). */
const PLACED = "parked-taken:1204.3,-88.1";

const v57 = (flags: readonly string[]) => ({ ...snapshot({ domain: { ...createDomainState(), flags: [...flags], preferences: { cameraMode: "TPP" } } }), version: 57 });
const flagsOf = (payload: Record<string, unknown>): unknown => (payload.domain as { flags: unknown }).flags;

describe("a taken parked car's flag in the save (v57 to v58, G-978)", () => {
  it("is schema v58 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(58);
  });

  it("names a known index's car by its place, drops an unknown, a negative and a past-the-list index, and keeps a place", () => {
    const old = ["met_fixer", "parked-taken:0", "parked-taken:13", "parked-taken:25", "parked-taken:26", "parked-taken:302", "parked-taken:-1", PLACED];
    const loaded = decodeSave("v57", wrap(v57([...old].sort())));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.domain.flags).toEqual(["met_fixer", PLACED, FIRST, MIDDLE, LAST].sort());
  });

  it("keeps the flags sorted and without duplicates: an index naming a place already flagged", () => {
    const out = MIGRATIONS[57]!(v57(["parked-taken:0", FIRST, "story:z"].sort()));
    expect(flagsOf(out)).toEqual([FIRST, "story:z"]);
  });

  it("changes only the version of a save without an index flag, whatever else it flags", () => {
    for (const flags of [[], ["met_fixer"], ["met_fixer", PLACED, "parked-taken:not-a-place"]]) {
      const old = v57(flags);
      expect(MIGRATIONS[57]!(old)).toEqual({ ...old, version: 58 });
    }
    expect(MIGRATIONS[57]!({ version: 57 })).toEqual({ version: 58 });
    expect(MIGRATIONS[57]!({ version: 57, domain: { flags: "parked-taken:3" } })).toEqual({ version: 58, domain: { flags: "parked-taken:3" } });
  });

  it("names the places through the whole chain from v1, and a second pass changes nothing", () => {
    const old = v1Payload();
    const chained = migrate({ ...old, domain: { ...old.domain, flags: ["met_fixer", "parked-taken:2", "parked-taken:40"] } });
    expect(chained.version).toBe(SAVE_SCHEMA_VERSION);
    expect(flagsOf(chained)).toEqual(["met_fixer", "parked-taken:733.0,225.1"]);
    expect(migrate(chained)).toBe(chained);
    const again = MIGRATIONS[57]!({ ...chained, version: 57 });
    expect(again).toEqual({ ...chained, version: 58 });
  });

  it("holds 26 distinct places on the decimetre grid of `parkedPlace`", () => {
    expect(V57_PARKED_PLACES).toHaveLength(26);
    expect(new Set(V57_PARKED_PLACES).size).toBe(26);
    for (const p of V57_PARKED_PLACES) expect(p).toMatch(/^-?\d+\.\d,-?\d+\.\d$/);
  });
});
