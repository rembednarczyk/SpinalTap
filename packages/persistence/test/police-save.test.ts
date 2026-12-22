import { describe, expect, it } from "vitest";
import { MOST_POLICE_BEATS, type PoliceSnapshot, type PoliceUnitSnapshot, SAVE_SCHEMA_VERSION } from "@seki/core";
import { MIGRATIONS, checksum, decodeSave, encodeSave, findSchemaError } from "../src";
import { snapshot } from "./fixtures";

/** Tessen's calls and its units on them in the save (ADR-0116 stage 5b, G-1211): schema v59 and the v58 -> v59 migration. */

const wrap = (payload: unknown) => {
  const text = JSON.stringify(payload);
  return JSON.stringify({ format: "seki-save", checksum: checksum(text), payload: text });
};

const CALL = { at: { x: 2590.5, y: -24.1, z: 301.25 }, kind: "secure" as const, seconds: 60 };
const UNIT: PoliceUnitSnapshot = {
  unit: 5,
  call: CALL,
  stage: "engage",
  path: { points: [[2510.1, 280.3], [2560.75, 296.0], [2588.2, 300.9]], speeds: [12.98, 12.98, 4], cost: 7.35 },
  along: 76.2,
  left: 41.5,
  stuck: 0,
  ghost: 0,
  unseen: 0.25,
  aside: -0.4,
  blocked: 0,
  input: { throttle: 0, brake: 1, steer: 0, handbrake: true },
  car: {
    model: "tessen-hover",
    tint: 0,
    pos: { x: 2588.1, y: -23.2, z: 300.95 },
    q: { w: 0.74, x: 0, y: 0.6726, z: 0 },
    vel: { x: 0, y: 0, z: 0 },
    ang: { x: 0, y: 0, z: 0 },
    wheels: [],
    rpm: 0,
    gear: 0,
    shift: 0,
    controls: { throttle: 0, brake: 1, steer: 0, handbrake: true },
    asleep: false,
    still: 3.2,
    repulsors: [0.011, 0.002, 0.004, -0.012],
    airBrake: 1,
  },
  crew: ["security:3@51210", "security:4@51210"],
};
const POLICE: PoliceSnapshot = { calls: [{ ...CALL, seconds: 30 }], units: [UNIT, { ...UNIT, unit: 2, stage: "respond", car: undefined, crew: undefined, left: 0 }] };
const errorOf = (police: unknown): string | null => findSchemaError(snapshot({ police } as never) as unknown as Record<string, unknown>);

describe("Tessen's units on calls in the save (v58 to v59, ADR-0116 stage 5b)", () => {
  it("is schema v59 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(59);
  });

  it("a v58 save changes only the version: none was saved out (no `police`, the empty list), its patrols are on their beats", () => {
    const old = { version: 58, tick: 5, entities: [], cars: [{ model: "sedan" }] };
    expect(MIGRATIONS[58]!(old)).toEqual({ ...old, version: 59 });
    const loaded = decodeSave("v58", wrap({ ...snapshot(), version: 58 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.police).toBeUndefined();
  });

  it("keeps them through the codec: the call, the stage, the way, the counters, the car and the crew's keys", () => {
    const police = JSON.parse(JSON.stringify(POLICE)) as PoliceSnapshot;
    expect(decodeSave("slot", encodeSave(snapshot({ police }))).police).toEqual(police);
  });

  it("refuses what cannot be: no call, a stage unknown, a way with no speed or no length, a beat past the most, a counter below 0, a car not Tessen's or hers, a crew not of the heat's, two units of a beat", () => {
    expect(errorOf(POLICE)).toBeNull();
    expect(errorOf({ calls: [] })).toBe("police");
    expect(errorOf({ ...POLICE, calls: [{ ...CALL, kind: "rob" }] })).toBe("police call");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, call: undefined }] })).toBe("police unit call");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, stage: "lunch" }] })).toBe("police unit stage");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, path: { ...UNIT.path, speeds: [12.98, 0, 4] } }] })).toBe("police unit path");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, path: { ...UNIT.path, speeds: [12.98] } }] })).toBe("police unit path");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, path: { points: [[2510.1, 280.3]], speeds: [12.98], cost: 0 } }] })).toBe("police unit path");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, path: { points: [[2510.1, 280.3], [2510.1, 280.3]], speeds: [12.98, 12.98], cost: 0 } }] })).toBe("police unit path");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, unit: 999 }] })).toBe("police unit beat");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, unit: MOST_POLICE_BEATS - 1 }] })).toBeNull();
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, along: -1 }] })).toBe("police unit counters");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, input: { ...UNIT.input, brake: 2 } }] })).toBe("police unit input");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, car: { ...UNIT.car!, model: "sedan" } }] })).toBe("police car wheels");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, car: { ...UNIT.car!, driving: true } }] })).toBe("police car");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, crew: ["stray:1"] }] })).toBe("police unit crew");
    expect(errorOf({ ...POLICE, units: [{ ...UNIT, crew: ["security:3@51210", "security:3@51210"] }] })).toBe("police unit crew");
    expect(errorOf({ ...POLICE, units: [UNIT, UNIT] })).toBe("police units beats");
  });
});

describe("a unit's way of one point in the save (G-1873)", () => {
  const HERE = { points: [[2510.1, 280.3]] as [number, number][], speeds: [12.98], cost: 0 };
  const at = (over: object): PoliceSnapshot => ({ calls: [], units: [{ ...UNIT, along: 0, path: HERE, ...over }] });
  const load = (police: unknown) => decodeSave("slot", encodeSave(snapshot({ police } as never))).police;

  it("loads the saves made while a unit had nowhere to go, at every stage: a centimetre of line up to that point, the rest as saved", () => {
    for (const stage of ["respond", "arrive", "dismount", "engage", "remount", "return"] as const) {
      const [u] = load(at({ stage }))!.units;
      expect(u!.path.points, stage).toHaveLength(2);
      expect(u!.path.points[1]).toEqual([2510.1, 280.3]);
      expect(u!.path.points[0]![0]).toBe(2510.1);
      expect(280.3 - u!.path.points[0]![1]).toBeCloseTo(0.01, 6);
      expect({ ...u, path: { ...u!.path, points: HERE.points } }).toEqual(JSON.parse(JSON.stringify({ ...at({ stage }).units[0], path: { ...HERE, speeds: [12.98, 12.98] } })));
    }
  });

  it("leaves whole ways as they are, and refuses the ones that cannot be as before", () => {
    const police = JSON.parse(JSON.stringify(POLICE)) as PoliceSnapshot;
    expect(load(police)).toEqual(police);
    for (const path of [{ ...HERE, points: [] }, { ...HERE, points: [], speeds: [] }, { ...HERE, speeds: [] }, { ...HERE, speeds: [0] }, { ...HERE, points: [[1]] }, { ...HERE, points: [["a", 1]] }, { ...HERE, points: [1] }, null])
      expect(() => load(at({ path })), JSON.stringify(path)).toThrow("police unit path");
    expect(() => load({ calls: [], units: [null] })).toThrow("police unit");
    expect(() => load({ calls: [], units: 3 })).toThrow("police");
  });
});

describe("a patrol car's crew at its doors in the save (v59 to v60, ADR-0116 stage 5b2)", () => {
  const ACTS = [
    { key: "security:3@51210", right: false, kind: "exit" as const, t: 1.12 },
    { key: "security:4@51210", right: true, kind: "enter" as const, t: 1.4, walk: [2589.7, 302.4] as const },
  ];
  const WITH: PoliceSnapshot = { calls: [], units: [{ ...UNIT, acts: ACTS }] };

  it("is schema v60 or later", () => {
    expect(SAVE_SCHEMA_VERSION).toBeGreaterThanOrEqual(60);
  });

  it("a v59 save changes only the version: none of a crew was in a clip (it got out and in at once)", () => {
    const old = { version: 59, tick: 5, entities: [], police: POLICE };
    expect(MIGRATIONS[59]!(old)).toEqual({ ...old, version: 60 });
    const loaded = decodeSave("v59", wrap({ ...snapshot({ police: POLICE }), version: 59 }));
    expect(loaded.version).toBe(SAVE_SCHEMA_VERSION);
    expect(loaded.police?.units[0]?.acts).toBeUndefined();
  });

  it("keeps them through the codec: who, by which door, the clip, its time and the spot still to step onto", () => {
    const police = JSON.parse(JSON.stringify(WITH)) as PoliceSnapshot;
    expect(decodeSave("slot", encodeSave(snapshot({ police }))).police).toEqual(police);
  });

  it("refuses what cannot be: one not of the crew, twice, a clip unknown, no side, no time, a spot to step onto getting out", () => {
    const unit = (acts: unknown) => ({ calls: [], units: [{ ...UNIT, acts }] });
    expect(errorOf(WITH)).toBeNull();
    expect(errorOf(unit({}))).toBe("police unit acts");
    expect(errorOf(unit([{ ...ACTS[0], key: "security:9@1" }]))).toBe("police unit act");
    expect(errorOf(unit([ACTS[0], ACTS[0]]))).toBe("police unit acts keys");
    expect(errorOf(unit([{ ...ACTS[0], kind: "dance" }]))).toBe("police unit act");
    expect(errorOf(unit([{ ...ACTS[0], right: undefined }]))).toBe("police unit act");
    expect(errorOf(unit([{ ...ACTS[0], t: Number.NaN }]))).toBe("police unit act");
    expect(errorOf(unit([{ ...ACTS[0], walk: [1, 2] }]))).toBe("police unit act walk");
    expect(errorOf(unit([{ ...ACTS[1], walk: [1] }]))).toBe("police unit act walk");
  });
});
