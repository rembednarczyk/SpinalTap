import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { JOIN, chainRefs, piecesOf, placedChains, polylineLength, roadHalfWidth, turnedRound } from "../src/content/lublin/road-chains";
import { ROAD_CHAINS, type RoadChain } from "../src/content/lublin/roads";
import type { LublinChunkData } from "../src/content/lublin/types";
import { chainIdsOf, projectOn, trafficLanes } from "../src/content/traffic";
// The net made from the whole city here (ADR-0115 B3c5c2): the game reads `TRAFFIC_ROUTES` from the map tiles.
const TRAFFIC_LANES = trafficLanes();

/*
 * The streets' chains by stable id and their pieces by linear reference (ADR-0115 B3c5a, ISO 19148): a chain is
 * known by its first piece's chunk and street and its place in its key, not by its index in the city's list, and
 * every piece of a street with traffic says in its chunk's content where along its whole chain it lies, how long
 * the chain is and how far its carriageway reaches, so a tile's own content can place what lies along the street.
 */

const byId = new Map(ROAD_CHAINS.map((c) => [c.id, c] as const));
type Piece = { chunk: LublinChunkData; street: number };
const pieces: Piece[] = MAP_CHUNKS.flatMap((chunk) => chunk.streets.map((_, street) => ({ chunk, street })));
const pointsOf = (line: readonly number[]): [number, number][] => Array.from({ length: line.length / 2 }, (_, i) => [line[2 * i]!, line[2 * i + 1]!]);

describe("the streets' chains by id and their pieces by linear reference (ADR-0115 B3c5a)", () => {
  it("gives every chain its own id: the chunk and street of its piece listed first in the table", () => {
    expect(byId.size).toBe(ROAD_CHAINS.length);
    const order = new Map(MAP_CHUNKS.map((c, i) => [c.id, i] as const));
    for (const p of placedChains(MAP_CHUNKS)) {
      const first = [...p.members].sort((a, b) => order.get(a.chunk.id)! - order.get(b.chunk.id)! || a.street - b.street)[0]!;
      expect(p.chain.id).toBe(`${first.chunk.id}.${first.street}`);
      expect(first.chunk.streets[first.street]!.name).toBe(p.chain.name);
    }
  });

  it("keeps a chain's id, and its points, when the chunks before it in the city are left out", () => {
    // The Krakowskie's chunks out: every chain of the rest that lies wholly in the rest is the same line under the same id,
    // though its index in the city's list moves; the old ids (`#<index>`) of those after them would all have moved. Its
    // `kind` and `district` are its key's first piece's (a chain of the street in the Krakowskie's may give them), as before.
    const rest = MAP_CHUNKS.filter((c) => c.district !== MAP_CHUNKS[0]!.district);
    const restIds = new Set(rest.map((c) => c.id));
    const whole = placedChains(MAP_CHUNKS).filter((p) => p.members.every((m) => restIds.has(m.chunk.id)));
    const part = new Map(placedChains(rest).map((p) => [p.chain.id, p.chain] as const));
    const line = ({ kind: _k, district: _d, ...c }: RoadChain) => c;
    expect(whole.length).toBeGreaterThan(40);
    let moved = 0;
    for (const p of whole) {
      expect(part.has(p.chain.id), p.chain.id).toBe(true);
      expect(line(part.get(p.chain.id)!), p.chain.id).toEqual(line(p.chain));
      if (ROAD_CHAINS.indexOf(byId.get(p.chain.id)!) !== [...part.keys()].indexOf(p.chain.id)) moved++;
    }
    expect(moved).toBeGreaterThan(40);
  });

  it("names every lane by its street and its chain's id", () => {
    for (const r of TRAFFIC_LANES) {
      const ids = chainIdsOf(r.id);
      expect(ids.length, r.id).toBeGreaterThan(0);
      for (const id of ids) expect(byId.has(id), `${r.id}: ${id}`).toBe(true);
      expect(byId.get(ids[0]!)!.name, r.id).toBe(r.street);
    }
  });

  it("writes into the chunks the references the chains give: each piece with traffic has one, no other street", () => {
    const refs = chainRefs(MAP_CHUNKS);
    for (const { chunk, street } of pieces) {
      const traffic = piecesOf(chunk).some((p) => p.street === street);
      expect(chunk.streets[street]!.chain, `${chunk.id} street ${street}`).toEqual(traffic ? refs.get(chunk)!.get(street) : undefined);
    }
    expect(pieces.filter((p) => p.chunk.streets[p.street]!.chain).length).toBeGreaterThan(300);
  });

  it("puts each piece where it lies along its chain, with the chain's length and its kerbs' median reach", () => {
    let reversed = 0;
    for (const { chunk, street } of pieces) {
      const st = chunk.streets[street]!;
      const ref = st.chain;
      if (!ref) continue;
      const chain = byId.get(ref.id)!;
      const at = `${chunk.id} ${st.name}`;
      expect(chain.name, at).toBe(st.name);
      expect(ref.length, at).toBeCloseTo(polylineLength(chain.points), 2);
      expect(ref.half, at).toEqual([roadHalfWidth(chain, 1), roadHalfWidth(turnedRound(chain), 1)]);
      // Its first point lies at `s0` and its last a piece's length on, along the chain or against it; a joined end within `JOIN`.
      const pts = pointsOf(st.line);
      const len = polylineLength(pts);
      const end = ref.s0 + (ref.reversed ? -len : len);
      const s = (p: readonly [number, number]) => projectOn(chain.points, p[0], p[1]).s;
      const near = (got: number, want: number) => Math.min(Math.abs(got - want), Math.abs(got - want + ref.length), Math.abs(got - want - ref.length));
      expect(near(s(pts[0]!), ref.s0), `${at}: start`).toBeLessThan(JOIN + 0.01);
      expect(near(s(pts[pts.length - 1]!), end), `${at}: end`).toBeLessThan(JOIN + 0.01);
      expect(end, at).toBeGreaterThanOrEqual(-JOIN);
      expect(end, at).toBeLessThanOrEqual(ref.length + JOIN);
      if (ref.reversed) reversed++;
    }
    expect(reversed).toBeGreaterThan(0);
  });
});
