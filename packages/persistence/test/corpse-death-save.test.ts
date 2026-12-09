import { describe, expect, it } from "vitest";
import { type BodySnapshot, CORPSE_CAUSES, type EntitySnapshot, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** A corpse's death in the save (ADR-0119 E1): schema v56 and the v55 -> v56 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const KNOCKED: BodySnapshot = { playerAt: { x: -2, y: 0, z: 38.8 }, fought: false, found: false, reported: false, dead: false, carried: false, hidden: false };
const DEAD: BodySnapshot = { ...KNOCKED, dead: true, found: true };
const TAKEDOWN = { cause: "takedown", tick: 0, byPlayer: true } as const;

const lying = (key: string, downed: BodySnapshot): EntitySnapshot => ({ key, position: { x: 5, y: 0, z: 2 }, yaw: 0, pitch: 0, hp: null, cooldown: 0, alerted: false, downed });

/** A v55 payload with a dead and a knocked-out body in each of the three places bodies are saved. */
const v55 = () => ({
  ...snapshot({
    entities: [...snapshot().entities, lying("dead", DEAD), lying("out", KNOCKED)],
    reinforcements: {
      sent: 2,
      wait: 0,
      people: [
        { n: 1, since: 10, type: "tessen_guard", home: { x: 0, y: 0, z: 0 }, state: lying("security:1", DEAD) },
        { n: 2, since: 10, type: "tessen_guard", home: { x: 0, y: 0, z: 0 }, state: lying("security:2", KNOCKED) },
      ],
    },
    strayBodies: [
      { type: "hebi_ganger", enforcer: false, home: { x: 1, y: 0, z: 1 }, chunk: "c8_-1", state: lying("stray:0", DEAD) },
      { type: "hebi_ganger", enforcer: false, home: { x: 1, y: 0, z: 1 }, chunk: "c8_-1", state: lying("stray:1", KNOCKED) },
    ],
  }),
  version: 55,
});

const errorOf = (downed: unknown): string | null => findSchemaError(snapshot({ entities: [lying("x", downed as BodySnapshot)] }) as unknown as Record<string, unknown>);

describe("a corpse's death in the save (v55 to v56, ADR-0119 E1)", () => {
  it("is schema v56 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(56);
  });

  it("gives every dead body of a v55 save the takedown's death, the player's at tick 0, and a knocked-out one nothing", () => {
    const loaded = decodeSave("v55", wrap(v55()));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    const death = (s: EntitySnapshot | undefined) => s?.downed?.death ?? null;
    expect(death(loaded.entities.find((e) => e.key === "dead"))).toEqual(TAKEDOWN);
    expect(death(loaded.entities.find((e) => e.key === "out"))).toBeNull();
    expect(loaded.reinforcements?.people.map((p) => death(p.state))).toEqual([TAKEDOWN, null]);
    expect(loaded.strayBodies?.map((b) => death(b.state))).toEqual([TAKEDOWN, null]);
    // The rest of the save as it was.
    expect(loaded.entities.filter((e) => !e.downed)).toEqual(snapshot().entities);
  });

  it("changes only the version of a save with no bodies, and keeps a death already there", () => {
    expect(MIGRATIONS[55]!({ version: 55, entities: [] })).toEqual({ version: 56, entities: [] });
    const shot: BodySnapshot = { ...DEAD, death: { cause: "shot", tick: 7, byPlayer: false } };
    const out = MIGRATIONS[55]!({ version: 55, entities: [lying("shot", shot)] });
    expect((out.entities as EntitySnapshot[])[0]!.downed).toEqual(shot);
  });

  it("keeps a corpse's death of every cause through the codec", () => {
    const entities = CORPSE_CAUSES.map((cause, i) => lying(`c${i}`, { ...DEAD, death: { cause, tick: 100 + i, byPlayer: i % 2 === 0 } }));
    const s = snapshot({ entities });
    expect(findSchemaError(s as unknown as Record<string, unknown>)).toBeNull();
    expect(decodeSave("slot", encodeSave(s)).entities).toEqual(entities);
  });

  it("refuses a death of no known cause, of a later tick than the save's, of nobody's, or on one alive", () => {
    expect(errorOf({ ...DEAD, death: TAKEDOWN })).toBeNull();
    for (const bad of [
      { ...DEAD, death: { ...TAKEDOWN, cause: "boredom" } },
      { ...DEAD, death: { ...TAKEDOWN, tick: -1 } },
      { ...DEAD, death: { ...TAKEDOWN, tick: 901 } },
      { ...DEAD, death: { ...TAKEDOWN, byPlayer: "yes" } },
      { ...DEAD, death: "shot" },
      { ...KNOCKED, death: TAKEDOWN },
    ]) {
      expect(errorOf(bad)).toBe("entity x downed");
    }
  });
});
