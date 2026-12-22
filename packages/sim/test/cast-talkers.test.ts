import { describe, expect, it } from "vitest";
import { UNNAMED_CAST, castViewOf } from "../src/content/cast";
import { ENCOUNTERS } from "../src/content/encounters";
import { WORLD_CHUNKS } from "../src/content/world-map";

/**
 * Everyone of the story she can talk to has an entry in the cast (ADR-0132 E0), so the same person
 * stands there in every game: the archivist of Kagami, in the finale of act III, was drawn from the
 * passers-by as a grey-haired schoolgirl in a cap.
 */

/** People who are a crowd by design, their look drawn from a pool: a trade's sellers, the vigil's faithful. */
const CROWDS: readonly RegExp[] = [/^seller-/, /^faithful-\d+$/];

describe("the people of the story she talks to (ADR-0132 E0)", () => {
  it("each has a model of their own in the cast", () => {
    const talkers = WORLD_CHUNKS.flatMap((c) => c.actors)
      .filter((a) => a.kind === "npc" && a.interactable?.kind === "dialogue")
      .map((a) => a.spawn.key);
    const scenes = ENCOUNTERS.flatMap((e) => (e.npcKey ? [e.npcKey] : []));
    expect(talkers.length).toBeGreaterThan(50);
    expect([...talkers, ...scenes].filter((key) => !castViewOf(key, key).cast && !CROWDS.some((c) => c.test(key)))).toEqual([]);
    // The crowds are there: the exceptions name nobody who is gone.
    for (const c of CROWDS) expect(talkers.some((k) => c.test(k)), String(c)).toBe(true);
  });

  it("the archivist is a role with a look, her corpse no story's (ADR-0119 E5)", () => {
    expect(castViewOf("archivist", "archivist").cast).toBe("archivist");
    expect(UNNAMED_CAST.has("archivist")).toBe(true);
  });
});
