import { describe, expect, it } from "vitest";
import { DIFFICULTY_PRESETS, type DifficultyProfile, NORMAL_DIFFICULTY, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** The difficulty's parry window in the save (ADR-0066 stage 3): schema v63 and the v62 -> v63 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};
const seven = (p: DifficultyProfile): Omit<DifficultyProfile, "parryWindow"> => {
  const { parryWindow: _w, ...rest } = p;
  return rest;
};

describe("the difficulty's parry window in the save (v62 to v63, ADR-0066 stage 3)", () => {
  it("is schema v63 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(63);
  });

  it("a preset stays the preset: Story 1.5, Normal 1, Hard 0.8; a custom profile gets 1", () => {
    for (const p of [DIFFICULTY_PRESETS.story, DIFFICULTY_PRESETS.normal, DIFFICULTY_PRESETS.hard]) {
      expect(MIGRATIONS[62]!({ version: 62, domain: { difficulty: seven(p) } })).toEqual({ version: 63, domain: { difficulty: p } });
    }
    const custom = { ...seven(DIFFICULTY_PRESETS.story), awareness: 2 };
    expect(MIGRATIONS[62]!({ version: 62, domain: { difficulty: custom } })).toEqual({ version: 63, domain: { difficulty: { ...custom, parryWindow: 1 } } });
  });

  it("the profile waiting for a fight's end gets its window too", () => {
    const old = { version: 62, pendingDifficulty: seven(DIFFICULTY_PRESETS.hard), domain: { difficulty: seven(NORMAL_DIFFICULTY) } };
    expect(MIGRATIONS[62]!(old)).toEqual({ version: 63, pendingDifficulty: DIFFICULTY_PRESETS.hard, domain: { difficulty: NORMAL_DIFFICULTY } });
  });

  it("a v62 Story save loads as a valid current snapshot on Story", () => {
    const s = snapshot();
    const loaded = decodeSave("v62", wrap({ ...s, version: 62, domain: { ...s.domain, difficulty: seven(DIFFICULTY_PRESETS.story) } }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.domain.difficulty).toEqual(DIFFICULTY_PRESETS.story);
    expect(findSchemaError(loaded as unknown as Record<string, unknown>)).toBeNull();
  });
});
