import { describe, expect, it } from "vitest";
import * as activitySpots from "../../../packages/sim/src/content/activity-spots";
import * as crowd from "../../../packages/sim/src/content/crowd";
import * as crowdBarriers from "../../../packages/sim/src/content/crowd-barriers";
import * as crowdSpots from "../../../packages/sim/src/content/crowd-spots";
import * as furnitureIndex from "../../../packages/sim/src/content/furniture-index";
import * as chunkReach from "../../../packages/sim/src/content/lublin/chunk-reach";
import * as surfaces from "../../../packages/sim/src/content/lublin/surfaces";
import * as terrain from "../../../packages/sim/src/content/lublin/terrain";
import * as tileSlot from "../../../packages/sim/src/content/lublin/tile-slot";
import * as parkedCars from "../../../packages/sim/src/content/parked-cars";
import * as streetProps from "../../../packages/sim/src/content/street-props";
import * as worldMap from "../../../packages/sim/src/content/world-map";
import * as traffic from "../../../packages/sim/src/content/traffic";
import * as trafficStretches from "../../../packages/sim/src/systems/traffic-body-stretches";
import * as vehicleTraffic from "../../../packages/sim/src/world/traffic";
import * as footZones from "../../../packages/sim/src/world/vehicle/foot-zones";
import { getterOf, MEMO_CASES, memoModules } from "../src/memo-cases.ts";
import { compareMemo, memoTable, nsPerCall, type Clock } from "../src/memo-stats.ts";

/** A clock that moves only when the measured call says so: `cost(run)` ns a call in that run. */
const fakeClock = (cost: (run: number) => number, calls: number): { clock: Clock; call: () => void } => {
  let t = 0n;
  let reads = 0;
  let made = 0;
  const warm = Math.ceil(calls / 40);
  return {
    clock: () => {
      reads++;
      return t;
    },
    call: () => {
      made++;
      // Warm-up calls are free, so a measure that counted them would be off.
      if (made > warm) t += BigInt(cost(Math.floor((reads - 1) / 2)));
    },
  };
};

describe("bench:memo: ns per call", () => {
  it("divides a run's time by its calls and takes the median of the runs", () => {
    const costs = [40, 10, 30, 50, 20];
    const { clock, call } = fakeClock((r) => costs[r]!, 1000);
    const r = nsPerCall(clock, call, 1000, 5);
    expect(r.runs).toEqual(costs);
    expect(r.median).toBe(30);
  });

  it("warms up before the clock runs: the first run costs as the rest", () => {
    const { clock, call } = fakeClock(() => 7, 4000);
    const r = nsPerCall(clock, call, 4000, 3);
    expect(r.runs).toEqual([7, 7, 7]);
  });
});

describe("bench:memo: HEAD against a ref", () => {
  const rows = (head: number[], ref: number[], floor = 10) => compareMemo(head.map((x) => ({ c: x })), ref.map((x) => ({ c: x })), floor)[0]!;

  it("compares the lowest round of each tree", () => {
    const r = rows([130, 120], [100, 104]);
    expect(r.head).toBe(120);
    expect(r.ref).toBe(100);
    expect(r.changePct).toBeCloseTo(20, 9);
    expect(r.noisePct).toBeCloseTo((10 / 120) * 100, 9);
    expect(r.flag).toBe("wolniej");
  });

  it("flags a change past the floor both ways, and nothing inside it", () => {
    expect(rows([100, 100], [130, 130]).flag).toBe("szybciej");
    expect(rows([108, 108], [100, 100]).flag).toBeNull();
    expect(rows([92, 92], [100, 100]).flag).toBeNull();
  });

  it("takes the noise of the same tree's rounds as the bar when it is above the floor", () => {
    // +30% against the ref, but the ref's own two rounds differ by 40%.
    const r = rows([130, 131], [100, 140]);
    expect(r.thresholdPct).toBeCloseTo(40, 9);
    expect(r.flag).toBeNull();
    expect(rows([130, 131], [100, 100]).flag).toBe("wolniej");
  });

  it("marks a case a tree lacks, without a change", () => {
    const [r] = compareMemo([{ c: 50 }, { c: 51 }], [{ c: null }, { c: null }], 10);
    expect(r).toMatchObject({ head: 50, ref: null, changePct: null, flag: "brak" });
  });

  it("prints one aligned row per case", () => {
    const t = memoTable(compareMemo([{ a: 12.34, b: 704 }, { a: 12.5, b: 710 }], [{ a: 12, b: 500 }, { a: 12.1, b: 505 }], 10));
    const lines = t.split("\n");
    expect(lines[0]).toMatch(/^przypadek\s+HEAD ns\s+ref ns\s+zmiana\s+szum\s+flaga$/);
    expect(lines[1]).toMatch(/^a\s+12,3\s+12,0\s+\+2,8%\s+1,3%$/);
    expect(lines[2]).toMatch(/^b\s+704\s+500\s+\+40,8%\s+1,0%\s+! wolniej$/);
  });
});

describe("bench:memo: the cases on today's sim", () => {
  const modules: Record<string, Record<string, unknown>> = {
    "content/activity-spots": activitySpots,
    "content/crowd": crowd,
    "content/crowd-barriers": crowdBarriers,
    "content/crowd-spots": crowdSpots,
    "content/furniture-index": furnitureIndex,
    "content/lublin/chunk-reach": chunkReach,
    "content/lublin/surfaces": surfaces,
    "content/lublin/terrain": terrain,
    "content/lublin/tile-slot": tileSlot,
    "content/parked-cars": parkedCars,
    "content/street-props": streetProps,
    "content/traffic": traffic,
    "content/world-map": worldMap,
    "systems/traffic-body-stretches": trafficStretches,
    "world/traffic": vehicleTraffic,
    "world/vehicle/foot-zones": footZones,
  };

  it("names the memories of ADR-0122 P7, each module imported here", () => {
    expect(MEMO_CASES.map((c) => c.name)).toEqual([
      "perChunk trafienie",
      "surfacesAt z komórki",
      "parkedCarsOf",
      "SHAPED_TERRAIN.get",
      "WORLD_CHUNKS.props",
      "CROWD_CHUNKS[id]",
      "WORLD_STREET_PROPS[id]",
      "leniwe punkty x+y+z",
      "footGroundAt",
      "furnitureNear",
      "barriersNear",
      "mayMeet trafienie",
      "vehiclePlan trafienie",
    ]);
    expect(memoModules()).toEqual(Object.keys(modules).sort());
  });

  it("finds every export and makes a call that gives a number", () => {
    const get = getterOf(modules);
    for (const c of MEMO_CASES) {
      const f = c.make(get);
      let sum = 0;
      const r = nsPerCall(process.hrtime.bigint, (k) => {
        sum += f(k);
      }, 2000, 3);
      expect(Number.isFinite(sum), c.name).toBe(true);
      expect(r.median, c.name).toBeGreaterThan(0);
    }
  });

  it("says which export a tree lacks", () => {
    expect(() => getterOf({ "content/crowd": {} })("content/crowd#CROWD_CHUNKS")).toThrow("brak content/crowd#CROWD_CHUNKS");
    expect(() => getterOf({})("content/crowd#CROWD_CHUNKS")).toThrow("brak");
  });
});
