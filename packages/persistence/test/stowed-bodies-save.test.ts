import { describe, expect, it } from "vitest";
import { type BodySnapshot, type CarSnapshot, type EntitySnapshot, SAVE_SCHEMA_VERSION, stowedSpotFlag } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** Bodies stowed for good in the save (ADR-0119 E4): schema v66 and the v65 -> v66 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const KNOCKED: BodySnapshot = { playerAt: { x: -2, y: 0, z: 38.8 }, fought: false, found: false, reported: false, dead: false, carried: false, hidden: false };
const DEAD: BodySnapshot = { ...KNOCKED, dead: true, death: { cause: "shot", tick: 0, byPlayer: true } };

const at = (x: number, y: number, z: number) => ({ x, y, z });
const lying = (key: string, downed: BodySnapshot, position = at(5, 0, 2)): EntitySnapshot => ({ key, position, yaw: 0, pitch: 0, hp: null, cooldown: 0, alerted: false, downed });

/** A v65 payload with hidden bodies (dead and knocked out) in each of the three places bodies are saved, and one lying out. */
const v65 = () => {
  const base = snapshot();
  return {
    ...snapshot({
      entities: [
        ...base.entities,
        lying("dead-hid", { ...DEAD, hidden: true }, at(10.5, 0, -3.25)),
        lying("out-hid", { ...KNOCKED, hidden: true }, at(1, 3.5, 2)),
        lying("lies", DEAD),
      ],
      reinforcements: {
        sent: 1,
        wait: 0,
        people: [{ n: 1, since: 10, type: "tessen_guard", home: at(0, 0, 0), state: lying("security:1@10", { ...KNOCKED, hidden: true }, at(7, 0, 7)) }],
      },
      strayBodies: [
        { type: "hebi_ganger", enforcer: false, home: at(1, 0, 1), chunk: "c8_-1", state: lying("stray:0", { ...DEAD, hidden: true }, at(-4, 0, 9)) },
        { type: "hebi_ganger", enforcer: false, home: at(1, 0, 1), chunk: "c8_-1", state: lying("stray:1", DEAD) },
      ],
      domain: { ...base.domain, flags: ["down:out-hid", "met:kaito"] },
    }),
    version: 65,
  };
};

describe("bodies stowed for good in the save (v65 to v66, ADR-0119 E4)", () => {
  it("is schema v66 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(66);
  });

  it("drops every hidden body for its spot's flag; one knocked out dies of it; one lying out stays", () => {
    const loaded = decodeSave("v65", wrap(v65()));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.entities.map((e) => e.key)).toEqual([...snapshot().entities.map((e) => e.key), "lies"]);
    expect(loaded.reinforcements?.people).toEqual([]);
    expect(loaded.strayBodies?.map((b) => [b.state.key, b.state.position])).toEqual([["stray:0", at(5, 0, 2)]]);
    expect(loaded.domain.flags).toEqual(
      [
        "dead:out-hid",
        "dead:security:1@10",
        "met:kaito",
        stowedSpotFlag(at(10.5, 0, -3.25)),
        stowedSpotFlag(at(1, 3.5, 2)),
        stowedSpotFlag(at(7, 0, 7)),
        stowedSpotFlag(at(-4, 0, 9)),
      ].sort(),
    );
    expect(stowedSpotFlag(at(10.5, 0, -3.25))).toBe("stowed:10.50,0.00,-3.25");
  });

  it("M0's courier knocked out and hidden is killed too: `killed:hebi_courier`, as the death system raises it", () => {
    const out = MIGRATIONS[65]!({ version: 65, entities: [lying("courier", { ...KNOCKED, hidden: true }, at(3, 0, 4))], domain: { flags: ["down:courier"] } });
    expect(out.entities).toEqual([]);
    expect((out.domain as { flags: string[] }).flags).toEqual(["dead:courier", "killed:hebi_courier", stowedSpotFlag(at(3, 0, 4))]);
  });

  it("changes only the version of a save with no hidden bodies", () => {
    expect(MIGRATIONS[65]!({ version: 65, entities: [lying("lies", DEAD)] })).toEqual({ version: 66, entities: [lying("lies", DEAD)] });
  });

  it("keeps a car's trunk through the codec and refuses one that is not `true`", () => {
    const wheel = { omega: 0, compression: 0.06, alpha: 0 };
    const car: CarSnapshot = { model: "sedan", tint: 41, pos: at(820.4, -20.1, 351.9), q: { w: 1, x: 0, y: 0, z: 0 }, vel: at(0, 0, 0), ang: at(0, 0, 0), wheels: [wheel, wheel, wheel, wheel], rpm: 900, gear: 1, shift: 0, controls: { throttle: 0, brake: 0, steer: 0, handbrake: false }, asleep: true, still: 3, trunk: true };
    const errorOf = (cars: unknown): string | null => findSchemaError(snapshot({ cars } as never) as unknown as Record<string, unknown>);
    expect(errorOf([car])).toBeNull();
    expect(decodeSave("slot", encodeSave(snapshot({ cars: [car] }))).cars?.[0]?.trunk).toBe(true);
    expect(errorOf([{ ...car, trunk: false }])).toBe("car trunk");
  });
});
