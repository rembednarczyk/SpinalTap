import { describe, expect, it } from "vitest";
import { VEHICLE_SIZE } from "@seki/core";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { ROAD_CHAINS } from "../src/content/lublin/roads";
import { PARKED_CARS, type ParkedCar } from "../src/content/parked-cars";
import { furnitureNear } from "../src/content/furniture-index";
import { distanceToPiece } from "../src/content/lublin/furniture";
import { projectOn } from "../src/content/traffic";
import { pointAt } from "../src/content/traffic-lane";
import { carParkBox } from "../src/content/lublin/car-parks";
import { chainsNear } from "../src/content/lublin/roads";
import { pairSegmentDistance } from "../src/content/parked-geometry";
import { nearRing } from "../src/content/parked-cars";
import { KERB_LINE_REACH, bayStreets, kerbCars, kerbStreets } from "../src/content/parked-kerb";
import { bodyOf } from "@seki/core";
import { chainsAmong, polylineLength } from "../src/content/lublin/roads";
import { ParkedClash } from "../src/content/parked-clash";
import { JUNCTION_CLEAR, KERB_BAY, KERB_NUDGE, KERB_SLIDE, KERB_TAKEN, fits, hash, modelAt } from "../src/content/parked-fit";
import { type ParkingLot, PARKING_LOTS, bodyInLot, inLot } from "../src/content/parked-lots";
import { chunkOf, inKerbPark } from "../src/content/parked-street-rules";
import { KERB_ROOM, laneOffset, offsetLine, roadHalfWidth, turnedRound } from "../src/content/traffic-net";

type P = { readonly x: number; readonly z: number };

const ringOf = (id: string): P[] => {
  const park = MAP_CHUNKS.flatMap((c) => c.carParks ?? []).find((p) => p.id === id)!;
  return Array.from({ length: park.outline.length / 2 }, (_, i) => ({ x: park.outline[2 * i]!, z: park.outline[2 * i + 1]! }));
};

const inRing = (q: P, r: readonly P[]) => {
  let on = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]!.z > q.z !== r[j]!.z > q.z && q.x < ((r[j]!.x - r[i]!.x) * (q.z - r[i]!.z)) / (r[j]!.z - r[i]!.z) + r[i]!.x) on = !on;
  return on;
};

const carsIn = (ring: readonly P[]) => PARKED_CARS.filter((c) => inRing(c, ring));

/** A car's corners pulled `inset` metres in along both its sides. */
const corners = (c: ParkedCar, inset: number): P[] => {
  const { width, length } = VEHICLE_SIZE[c.model];
  const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const [hw, hl] = [width / 2 - inset, length / 2 - inset];
  return [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ x: c.x + fz * hw * a + fx * hl * b, z: c.z - fx * hw * a + fz * hl * b })));
};

/**
 * The car street a bay car is by, and its way there as the traffic beside the car drives it
 * (right-hand: a two-way street's axis way on its right, the other way on its left).
 */
const streetBy = (c: ParkedCar) => {
  const street = ROAD_CHAINS.filter((r) => r.use === "cars").reduce((m, r) => (projectOn(r.points, c.x, c.z).d < projectOn(m.points, c.x, c.z).d ? r : m));
  const on = projectOn(street.points, c.x, c.z);
  const p = pointAt(street.points, on.s);
  const way = !street.oneway && on.side < 0 ? -1 : 1;
  return { street, d: on.d, tx: p.tx * way, tz: p.tz * way };
};

const deg = (r: number) => (r * 180) / Math.PI;

describe("cars of Lublin's kerb car parks mapped without `orientation` (G-187)", () => {
  // Krakowskie Przedmieście w55897048 (~60°, 15 bays) and Radziwiłłowska w883991779 (65–70°, 6), orthophoto PZGiK.
  it.each([
    ["w55897048", 10],
    ["w883991779", 1],
  ])("stand aslant in the deep strip %s, 60° off the street, nose first to the kerb in the traffic's way, wholly in it", (id, least) => {
    const ring = ringOf(id);
    const cars = carsIn(ring);
    expect(cars.length).toBeGreaterThanOrEqual(least);
    for (const c of cars) {
      const at = `${c.model} ${c.x},${c.z}`;
      const s = streetBy(c);
      const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
      expect(Math.abs(deg(Math.acos(Math.abs(fx * s.tx + fz * s.tz))) - 60), at).toBeLessThanOrEqual(10);
      expect(fx * s.tx + fz * s.tz, `${at} in the traffic's way`).toBeGreaterThan(0);
      const nose = projectOn(s.street.points, c.x + fx * 2, c.z + fz * 2).d;
      expect(nose, `${at} nose to the kerb`).toBeGreaterThan(s.d);
      for (const q of corners(c, 0.1)) expect(inRing(q, ring), `${at} corner ${q.x.toFixed(2)},${q.z.toFixed(2)}`).toBe(true);
    }
  });

  it("stand along the kerb in a strip shallower than 4.5 m (Lubartowska w471191535, 4.2 m)", () => {
    const ring = ringOf("w471191535");
    const cars = carsIn(ring);
    expect(cars.length).toBeGreaterThan(0);
    for (const c of cars) {
      const s = streetBy(c);
      expect(Math.abs(Math.sin(c.yaw) * s.tx + Math.cos(c.yaw) * s.tz), `${c.model} ${c.x},${c.z}`).toBeGreaterThan(Math.cos((20 * Math.PI) / 180));
    }
  });
});

/** Points of a car's body: a 9 by 9 grid over its footprint. */
const bodyGrid = (c: ParkedCar): P[] => {
  const { width, length } = VEHICLE_SIZE[c.model];
  const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const k = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => i / 8 - 0.5);
  return k.flatMap((a) => k.map((b) => ({ x: c.x + fz * width * a + fx * length * b, z: c.z - fx * width * a + fz * length * b })));
};

const segmentGap = (p: P, a: P, b: P) => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
};

describe("cars of a kerb car park by the furniture and the footway past its kerb (G-189)", () => {
  // Radziwiłłowska w883991779: six bays, all taken in Lublin; parking meter n9596788047 and the pavement's footway just past the kerb (T-104).
  it("fill Radziwiłłowska's bays the occupancy leaves, wholly in the strip, off the meter and the footway's mapped width", () => {
    const ring = ringOf("w883991779");
    const cars = carsIn(ring);
    expect(cars.length).toBeGreaterThanOrEqual(3);
    const footways = MAP_CHUNKS.flatMap((c) => c.footWays ?? []).map((w) => ({ half: w.width / 2, pts: Array.from({ length: w.line.length / 2 }, (_, i) => ({ x: w.line[2 * i]!, z: w.line[2 * i + 1]! })) }));
    expect(furnitureNear(153.5, 82.7).some((f) => Math.hypot(f.x - 153.5, f.z - 82.7) < 0.2), "the meter").toBe(true);
    for (const c of cars) {
      const at = `${c.model} ${c.x},${c.z}`;
      for (const q of corners(c, 0)) expect(inRing(q, ring), `${at} corner ${q.x.toFixed(2)},${q.z.toFixed(2)}`).toBe(true);
      const body = bodyGrid(c);
      for (const f of furnitureNear(c.x, c.z)) expect(Math.min(...body.map((p) => distanceToPiece(f.item, p.x, p.z))), `${at} by ${f.item.prop} ${f.x},${f.z}`).toBeGreaterThan(0);
      for (const { half, pts } of footways) for (let i = 1; i < pts.length; i++) expect(Math.min(...body.map((p) => segmentGap(p, pts[i - 1]!, pts[i]!))), `${at} on a footway`).toBeGreaterThanOrEqual(half);
    }
  });

  // Ciasna w227679486: 8 m deep on a slope by a bend, mapped without `orientation`: no car aslant the kerb is level there. The
  // ground falls 0.4-0.5 m across a bay, and a bay steeper than T-087's 0.15 m stays empty: on main one car stood in its one
  // level bay, by the bays' phase along Ciasna's axis; with the street graph's axis (E4) the bays fall elsewhere and none is
  // level (the user's decision of 28.11: the empty strip is T-087's, back with the cars' tilt, G-133). Any car it keeps stands
  // across the kerb, wholly in the strip. OSM merged the strip into the yard's private lot w227679484 on 11.12.2026 (the
  // extracts of 17.12, ADR-0114 E5): the same ground, so the same check over the lot, and the strip's old outline (from the
  // extract of 178fffd9) stays empty as on main, the lot's surface bays included.
  it("keep any car of Ciasna's deep strip across the kerb and wholly in it, none on its slope", () => {
    const ring = ringOf("w227679484");
    const cars = carsIn(ring);
    for (const c of cars) for (const q of corners(c, 0.1)) expect(inRing(q, ring), `${c.model} ${c.x},${c.z} corner`).toBe(true);
    const oldStrip: P[] = [{ x: 632.83, z: 561.42 }, { x: 625.96, z: 543.93 }, { x: 618.25, z: 546.96 }, { x: 625.11, z: 564.44 }];
    expect(carsIn(oldStrip).map((c) => `${c.model} ${c.x},${c.z}`)).toEqual([]);
  });
});

describe("the streets the cars by the kerb and on Plac Zamkowy keep to, from their pieces near (ADR-0115 B3c6c)", () => {
  it("finds a kerb car park's streets as the whole streets near it, and keeps the square's bays off its ring as the whole ring", () => {
    // Each kerb car park's car roads with an axis within 16 m of its outline (`BAY_REACH`), as the whole chains near gave them.
    const parks = [...new Map(MAP_CHUNKS.flatMap((c) => c.carParks ?? []).map((p) => [p.id, p])).values()].filter((p) => ["street_side", "lane", "half_on_kerb"].includes(p.kind));
    let streets = 0;
    for (const p of parks) {
      const ring = Array.from({ length: p.outline.length / 2 }, (_, i): [number, number] => [p.outline[2 * i]!, p.outline[2 * i + 1]!]);
      const box = carParkBox(p);
      const want = chainsNear(box, 16).filter((c) => c.use === "cars" && ring.some(([x, z]) => projectOn(c.points, x, z).d < 16));
      expect(bayStreets({ ring, box }).map((c) => c.id), p.id).toEqual(want.map((c) => c.id));
      streets += want.length;
    }
    expect(parks.length).toBeGreaterThan(10);
    expect(streets).toBeGreaterThan(parks.length);
    // The square's bays: a lattice over it, near its ring as the whole chains named so were.
    const square = { minX: 712, maxX: 762, minZ: 188, maxZ: 300 };
    const whole = chainsNear(square, 4.5).filter((c) => c.name === "Plac Zamkowy");
    let near = 0;
    for (let x = square.minX - 3; x < square.maxX + 3; x += 0.9) {
      for (let z = square.minZ - 3; z < square.maxZ + 3; z += 0.9) {
        const want = whole.some((c) => c.points.some((q, i) => i > 0 && pairSegmentDistance(x, z, c.points[i - 1]!, q) < 4.5));
        expect(nearRing(x, z), `${x}, ${z}`).toBe(want);
        if (want) near++;
      }
    }
    expect(near).toBeGreaterThan(500);
  });

  it("lays every lot's kerb cars as the whole streets laid them", () => {
    const kerbed = (c: { use: string; kind: string }) => c.use === "cars" && ["residential", "tertiary", "unclassified"].includes(c.kind);
    // The kerb cars of a lot as before B3c6c, written out: the whole chains its chunks list, their kerb lines whole.
    const whole = (lot: ParkingLot): ParkedCar[] => {
      const out: ParkedCar[] = [];
      const laid = new ParkedClash();
      for (const c of chainsAmong(lot.chunks)) {
        if (!kerbed(c)) continue;
        const len = polylineLength(c.points);
        for (const st of [c, turnedRound(c)]) {
          const turned = c.oneway && st !== c;
          const half = roadHalfWidth(st, 1);
          if (half < KERB_ROOM) continue;
          const kerb = offsetLine(st.points, Math.max(half - 1.15, laneOffset(half) + 2.2));
          for (let s = JUNCTION_CLEAR; s < len - JUNCTION_CLEAR; s += KERB_BAY) {
            const p = pointAt(kerb, s);
            if (!inLot(lot, p.x, p.z) || hash(p.x, p.z, 1) / 0x100000000 >= KERB_TAKEN) continue;
            const yaw = turned ? Math.atan2(-p.tx, -p.tz) : Math.atan2(p.tx, p.tz);
            const model = bodyOf(modelAt(p.x, p.z), hash(p.x, p.z, 2));
            const car = (q: P): ParkedCar => ({ chunk: chunkOf(q.x, q.z), x: Math.round(q.x * 100) / 100, y: 0, z: Math.round(q.z * 100) / 100, yaw: Math.round(yaw * 1000) / 1000, model, tint: hash(p.x, p.z, 2) });
            const spot = KERB_SLIDE.flatMap((a) => KERB_NUDGE.map((d) => ({ x: p.x + p.tx * a + p.tz * d, z: p.z + p.tz * a - p.tx * d }))).find((q) => {
              const k = car(q);
              return !inKerbPark(q.x, q.z) && bodyInLot(lot, k.x, k.z, k.yaw, model) && fits(k.x, k.z, k.yaw, model, c.id) && !laid.clashes(q, k);
            });
            if (spot === undefined) continue;
            out.push(car(spot));
            laid.add(out.at(-1)!);
          }
        }
      }
      return out;
    };
    const lots = PARKING_LOTS();
    // A lot's side streets: of those its chunks name, every one with a segment within a kerb line's reach of it, and no other.
    for (const l of lots) {
      const got = kerbStreets(l).map((c) => c.id);
      const named = chainsAmong(l.chunks).filter(kerbed);
      // A segment's box off the lot's (a segment within the reach has its box within it).
      const gap = (a: readonly number[], b: readonly number[]) => Math.max(l.box.minX - Math.max(a[0]!, b[0]!), Math.min(a[0]!, b[0]!) - l.box.maxX, l.box.minZ - Math.max(a[1]!, b[1]!), Math.min(a[1]!, b[1]!) - l.box.maxZ);
      const near = named.filter((c) => c.points.some((q, i) => i > 0 && gap(c.points[i - 1]!, q) < KERB_LINE_REACH));
      expect(got.filter((id) => !named.some((c) => c.id === id)), `${l.slot}`).toEqual([]);
      expect(near.map((c) => c.id).filter((id) => !got.includes(id)), `${l.slot}`).toEqual([]);
    }
    const want = lots.map(whole);
    expect(lots.map(kerbCars)).toEqual(want);
    expect(want.flat().length).toBeGreaterThan(15);
  });
});
