import { type VehicleModel, bodyOf, pointInPairRingEvenOdd } from "@seki/core";
import { BAY_STEP, type BayLayout, bayDepth, bayLayouts, bayReach, bayYaw, stripCut, stripDepth } from "./kerb-bays";
import { carParkBox } from "./lublin/car-parks";
import { type LocalChain, localChainsNear, streetNamesIn } from "./lublin/chain-pieces";
import { KERB_ROOM, kerbOffset, kerbed } from "./lublin/road-chains";
import type { Pt } from "./lublin/roads";
import { footprint } from "./parked-geometry";
import { ParkedClash } from "./parked-clash";
import { JUNCTION_CLEAR, KERB_BAY, KERB_NUDGE, KERB_SLIDE, KERB_TAKEN, PARKED_MODELS, type ParkedCar, SQUARE_TAKEN, endsOffLanes, fits, hash, modelAt } from "./parked-fit";
import { type ParkingLot, bodyInLot, inLot, lotCarParks } from "./parked-lots";
import { CARRIAGEWAY_REACH, chunkOf, inKerbPark } from "./parked-street-rules";

/**
 * The cars along the kerbs (ADR-0050): along both kerbs of the side streets (`kerbCars`) and in the car parks the map draws
 * by a kerb (`bayCars`), a lot's own (ADR-0115 B3c4). A street is read as the pieces of its chain near the lot, with their
 * linear references (`chain-pieces.ts`, ADR-0115 B3c6c): the bays at the same steps from the street's ends as the whole
 * street lays them, without the street's chunks in other tiles.
 */

/** A kerb car park of a lot (a strip beside the carriageway, a parking lane, half on the pavement): its way of parking, outline and box. */
interface KerbPark {
  readonly orientation: string | undefined;
  readonly ring: readonly Pt[];
  readonly box: ReturnType<typeof carParkBox>;
}
const KERB_KINDS: ReadonlySet<string> = new Set(["street_side", "lane", "half_on_kerb"]);
/** The kerb car parks a lot's chunks list, each once, in the order of its first listing among them. */
const lotKerbParks = (lot: ParkingLot): readonly KerbPark[] =>
  lotCarParks(lot)
    .filter((p) => KERB_KINDS.has(p.kind))
    .map((p) => ({ orientation: p.orientation, ring: Array.from({ length: p.outline.length / 2 }, (_, i): Pt => [p.outline[2 * i]!, p.outline[2 * i + 1]!]), box: carParkBox(p) }));

/**
 * Most a kerb line's point lies off its street's axis (m): its offset, never past the widest half of a carriageway
 * (`CARRIAGEWAY_REACH`), and the centimetre it is rounded to (`kerbLine`).
 */
export const KERB_LINE_REACH = CARRIAGEWAY_REACH + 0.01;

/**
 * The side streets whose kerbs a lot lines: the chains of the streets its chunks name (`chainsAmong`'s: every chain of
 * such a street), in the city's order, those near enough for a kerb's point in the lot, as their pieces near it.
 */
export const kerbStreets = (lot: ParkingLot): LocalChain[] => {
  const named = new Set(lot.chunks.flatMap(streetNamesIn));
  return localChainsNear(lot.box, KERB_LINE_REACH).filter((c) => named.has(c.name) && kerbed(c));
};

/**
 * Cars along both kerbs of the side streets that have the room: on a two-way street each kerb is
 * the right-hand one of its way; on a one-way street both face the way it is driven. A lot's: the
 * streets its chunks list, each walked from its ends (the bays at the same steps from a street's ends in every
 * tile it crosses), the bays by its kerb's points in the lot, each car's body in it. A street is the pieces of its
 * chain near the lot (`localChainsNear`, ADR-0115 B3c6c): a kerb's point in the lot is no farther than
 * `KERB_LINE_REACH` off a segment of its chain there, and a bay past the pieces read is never the lot's.
 */
export const kerbCars = (lot: ParkingLot): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const laid = new ParkedClash();
  for (const c of kerbStreets(lot)) {
    for (const back of [false, true]) {
      // The far kerb of a one-way street is walked the other way, but its cars turn to the traffic's way.
      const turned = c.oneway && back;
      const half = c.half[back ? 1 : 0];
      if (half < KERB_ROOM) continue;
      // By the kerb, and never closer to the axis than the lane's car leaves room for.
      const off = kerbOffset(half);
      for (let s = JUNCTION_CLEAR; s < c.length - JUNCTION_CLEAR; s += KERB_BAY) {
        const p = c.kerbAt(back, off, s);
        if (!p || !inLot(lot, p.x, p.z) || hash(p.x, p.z, 1) / 0x100000000 >= KERB_TAKEN) continue;
        const yaw = turned ? Math.atan2(-p.tx, -p.tz) : Math.atan2(p.tx, p.tz);
        // Drawn by place, its body by its seed: a third of the sedans are Datsuns (`bodyOf`, 4.12).
        const model = bodyOf(modelAt(p.x, p.z), hash(p.x, p.z, 2));
        // The kerb line is the street's median one; where the carriageway is locally narrower the car edges in.
        const at = (a: number, d: number) => ({ x: p.x + p.tx * a + p.tz * d, z: p.z + p.tz * a - p.tx * d });
        const car = (q: { x: number; z: number }): ParkedCar => ({ chunk: chunkOf(q.x, q.z), x: Math.round(q.x * 100) / 100, y: 0, z: Math.round(q.z * 100) / 100, yaw: Math.round(yaw * 1000) / 1000, model, tint: hash(p.x, p.z, 2) });
        // A bay slid off a footway's mouth (G-143) may reach the last one's: it slides on past it instead.
        // Tried where the car stays, its place rounded to the centimetre: a corner fitted a few millimetres
        // inside the kerb must not end up past it (ADR-0078, the carriageway's edge as the buffer lays it).
        const spot = KERB_SLIDE.flatMap((a) => KERB_NUDGE.map((d) => at(a, d))).find((q) => {
          const k0 = car(q);
          return !inKerbPark(k0.x, k0.z) && bodyInLot(lot, k0.x, k0.z, k0.yaw, model) && fits(k0.x, k0.z, k0.yaw, model, c.id) && !laid.clashes(q, k0);
        });
        if (spot === undefined) continue;
        out.push(car(spot));
        laid.add(out.at(-1)!);
      }
    }
  }
  return out;
};

/** The farthest from a street's axis a kerb car park's cars are sought (m). */
export const BAY_REACH = 16;
/** Shifts towards the axis tried for a bay car off the kerb (m): its body no more than half a metre from it. */
const BAY_NUDGE = [0, -0.2, -0.4] as const;
/** Shifts along the kerb tried for a bay across it: under half its step, so the next bay keeps its own. */
const ACROSS_SLIDE = [0, -0.6, 0.6] as const;

/**
 * The car roads whose axis comes within `BAY_REACH` of a kerb car park's outline, in the city's order: read as the pieces
 * of their chains near it (`localChainsNear`, ADR-0115 B3c6c), a bay's point on the axis farther off the car park finds
 * none of it across (`stripCut`).
 */
export const bayStreets = (park: { readonly ring: readonly Pt[]; readonly box: KerbPark["box"] }): LocalChain[] =>
  localChainsNear(park.box, BAY_REACH).filter((c) => c.use === "cars" && park.ring.some(([x, z]) => c.nearest(x, z).d < BAY_REACH));

/**
 * The cars of one side of a street in one kerb car park, in a layout: a bay every `BAY_STEP`,
 * its car at the kerb (the strip's outer edge, G-177) turned as the layout says, with its whole
 * body in the car park. A model longer than the strip is deep gives way to a shorter one, and so
 * does one that fits nowhere in its bay (by a footway past the kerb, G-189).
 */
const stripCars = (lot: ParkingLot, park: KerbPark, c: LocalChain, side: 1 | -1, layout: BayLayout, laid: ParkedClash): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const turned = !c.oneway && side < 0;
  for (let s = 0; s < c.length; s += BAY_STEP[layout]) {
    const p = c.at(s);
    // Past the pieces read: no farther than `BAY_REACH` from the car park, and so none of its bays (`bayCars`).
    if (!p) continue;
    const across = (d: number) => ({ x: p.x + p.tz * side * d, z: p.z - p.tx * side * d });
    const cut = stripCut(park.ring, across, BAY_REACH);
    if (!cut) continue;
    const at = across((cut.from + cut.to) / 2);
    if (!inLot(lot, at.x, at.z) || hash(at.x, at.z, 1) / 0x100000000 >= SQUARE_TAKEN) continue;
    const tint = hash(at.x, at.z, 2);
    const models = PARKED_MODELS.map((m) => bodyOf(m, tint)).filter((m) => bayDepth(layout, m, cut) !== null);
    const drawn = bodyOf(modelAt(at.x, at.z), tint);
    const first = models.includes(drawn) ? drawn : models[hash(at.x, at.z, 3) % models.length];
    if (!first) continue;
    // Turned to the street by the car, not where the bay's line leaves the axis: on a bend the two part
    // by degrees 14 m out (G-1665, w861145536 by 3 Maja's bend: 6° askew of across).
    const yawAt = (x: number, z: number): number => bayYaw(layout, c.at(c.nearest(x, z).s) ?? p, side, turned);
    const tried = [first, ...[...new Set(models)].filter((m) => bayReach(layout, m) < bayReach(layout, first)).sort((a, b) => bayReach(layout, b) - bayReach(layout, a))];
    const spotOf = (model: VehicleModel): ParkedCar | undefined => {
      const depth = bayDepth(layout, model, cut)!;
      const car = (a: number, d: number): ParkedCar => {
        const q = across(depth + d);
        const x = Math.round((q.x + p.tx * a) * 100) / 100;
        const z = Math.round((q.z + p.tz * a) * 100) / 100;
        return { chunk: chunkOf(x, z), x, y: 0, z, yaw: yawAt(x, z), model, tint };
      };
      return (layout === "parallel" ? KERB_SLIDE : ACROSS_SLIDE)
        .flatMap((a) => BAY_NUDGE.map((d) => car(a, d)))
        .find(
          (k) =>
            footprint(k.x, k.z, k.yaw, model, 0).every(([x, z]) => pointInPairRingEvenOdd(x, z, park.ring)) &&
            bodyInLot(lot, k.x, k.z, k.yaw, model) &&
            fits(k.x, k.z, k.yaw, model, undefined, { ring: park.ring, axis: c, side }) &&
            (layout === "parallel" || endsOffLanes(k.x, k.z, k.yaw, model)) &&
            !laid.clashes(k, k),
        );
    };
    const spot = tried.reduce<ParkedCar | undefined>((got, m) => got ?? spotOf(m), undefined);
    if (!spot) continue;
    out.push(spot);
    // A layout that laid a car is the one kept (`bayCars`), so its cars count for the next ones at once.
    laid.add(spot);
  }
  return out;
};

/**
 * Cars in the car parks the map draws along a street's kerb (`parking=street_side`, `lane`,
 * `half_on_kerb`), walked along the street's axis on each side the area covers: by the kerb, as
 * full as Plac Zamkowy's, along it, aslant or across it as `bayLayouts` reads the area's
 * `orientation` and depth, the first layout any car fits in the lot. The kerb line of `kerbCars` is the
 * street's median one and misses a strip that only widens the carriageway in places. A lot's: the
 * kerb car parks its chunks list, each with its streets (`bayStreets`).
 */
export const bayCars = (lot: ParkingLot): ParkedCar[] => {
  const out: ParkedCar[] = [];
  const laid = new ParkedClash();
  for (const park of lotKerbParks(lot)) {
    for (const c of bayStreets(park)) {
      for (const side of [1, -1] as const) {
        const depth = stripDepth(park.ring, c, side, BAY_REACH);
        if (depth === 0) continue;
        out.push(...bayLayouts(park.orientation, depth).reduce<ParkedCar[]>((got, l) => (got.length > 0 ? got : stripCars(lot, park, c, side, l, laid)), []));
      }
    }
  }
  return out;
};
