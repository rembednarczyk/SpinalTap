import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { JOIN, arcOf, chainRefs, kerbLine, kerbOffset, kerbed, piecesOf, placedChains, polylineLength, roadHalfWidth, turnedRound } from "../src/content/lublin/road-chains";
import { ROAD_CHAINS, type RoadChain } from "../src/content/lublin/roads";
import type { LublinChunkData } from "../src/content/lublin/types";
import { chainIdsOf, projectOn, trafficLanes } from "../src/content/traffic";
import { offsetLine, pointAt } from "../src/content/traffic-net";
import { type LinePoint, type LocalChain, localChainsNear } from "../src/content/lublin/chain-pieces";
import { PARKING_LOTS } from "../src/content/parked-lots";
import { KERB_LINE_REACH } from "../src/content/parked-kerb";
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
/** The pieces of chains of `chunks` (their points as `chain-pieces.ts` reads them: the line, a joined head) with a point farther than `JOIN` off their chunk's bounds, and how far. */
const piecesPast = (chunks: readonly LublinChunkData[]): string[] =>
  chunks.flatMap((c) =>
    piecesOf(c).flatMap((p) => {
      const head = c.streets[p.street]!.chain?.head;
      const b = c.bounds;
      const off = Math.max(0, ...[...(head ? [head] : []), ...p.pts].map(([x, z]) => Math.max(b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ)));
      return off > JOIN ? [`${c.id} ${p.name} ${Math.round(off * 100) / 100} m`] : [];
    }),
  );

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
      expect(ref.length, at).toBe(polylineLength(chain.points));
      expect(ref.s0, at).toBe(arcOf(chain.points)[ref.at]);
      expect(ref.half, at).toEqual([roadHalfWidth(chain, 1), roadHalfWidth(turnedRound(chain), 1)]);
      expect(ref.left, at).toBe(roadHalfWidth(chain, -1));
      // Its lower end lies at `s0` and its upper end a piece's length on: its first point and its last, or its last and its first
      // when it runs against the chain; a joined end within `JOIN`.
      const pts = pointsOf(st.line);
      const len = polylineLength(pts);
      const [start, end] = ref.reversed ? [ref.s0 + len, ref.s0] : [ref.s0, ref.s0 + len];
      const s = (p: readonly [number, number]) => projectOn(chain.points, p[0], p[1]).s;
      const near = (got: number, want: number) => Math.min(Math.abs(got - want), Math.abs(got - want + ref.length), Math.abs(got - want - ref.length));
      expect(near(s(pts[0]!), start), `${at}: start`).toBeLessThan(JOIN + 0.01);
      expect(near(s(pts[pts.length - 1]!), end), `${at}: end`).toBeLessThan(JOIN + 0.01);
      expect(end, at).toBeGreaterThanOrEqual(-JOIN);
      expect(end, at).toBeLessThanOrEqual(ref.length + JOIN);
      if (ref.reversed) reversed++;
    }
    expect(reversed).toBeGreaterThan(0);
  });

  it("gives each piece what a reader along the street needs of the rest of its chain (ADR-0115 B3c6c)", () => {
    const rank = new Map(ROAD_CHAINS.map((c, i) => [c.id, i] as const));
    const counts = { prev: 0, next: 0, kind: 0, kerb: 0, left: 0 };
    for (const { chunk, street } of pieces) {
      const st = chunk.streets[street]!;
      const ref = st.chain;
      if (!ref) continue;
      const chain = byId.get(ref.id)!;
      const at = `${chunk.id} ${st.name}`;
      const pts = pointsOf(st.line);
      // The chain's points from the piece's lower end to its upper end are the piece's own, but for a joined end (`head`).
      const lo = ref.at;
      const hi = lo + pts.length - 1;
      const own = ref.reversed ? [...pts].reverse() : pts;
      expect(chain.points.slice(lo, hi + 1), at).toEqual([ref.head ?? own[0]!, ...own.slice(1)]);
      expect(ref.prev, at).toEqual(lo > 0 ? chain.points[lo - 1] : undefined);
      expect(ref.next, at).toEqual(hi < chain.points.length - 1 ? chain.points[hi + 1] : undefined);
      expect(ref.rank, at).toBe(rank.get(ref.id));
      expect(ref.kind ?? st.kind, at).toBe(chain.kind);
      const back = turnedRound(chain);
      const kerbs = [arcOf(kerbLine(chain.points, kerbOffset(ref.half[0])))[lo], arcOf(kerbLine(back.points, kerbOffset(ref.half[1])))[chain.points.length - 1 - hi]];
      expect(ref.kerb, at).toEqual(kerbed(chain) ? kerbs : undefined);
      if (ref.prev) counts.prev++;
      if (ref.next) counts.next++;
      if (ref.kind) counts.kind++;
      if (ref.kerb) counts.kerb++;
      if (ref.left !== ref.half[1]) counts.left++;
    }
    // Each kind of reference is written somewhere: pieces with the chain going on either side, a chain of another kind than its
    // piece, the kerbs' measures, and a left reach other than the reach walked back (the medians sample other points).
    for (const [what, n] of Object.entries(counts)) expect(n, what).toBeGreaterThan(5);
  });

  it("keeps every point of a chain's piece in its chunk's bounds, a joined end within `JOIN` (ADR-0115 B3c6d1e step 3, the curator's Z11a)", () => {
    // `localChainsNear` reads the chunks within its reach (and `JOIN`) of a place, and `chainReach` counts no piece across
    // a chunk's edge: both hold only while the import cuts the streets at the chunks' edges. 1245 points, 0 m off, on 11.12.
    const count = MAP_CHUNKS.reduce((n, c) => n + piecesOf(c).reduce((k, p) => k + p.pts.length, 0), 0);
    expect(count).toBeGreaterThan(1000);
    expect(piecesPast(MAP_CHUNKS)).toEqual([]);
    // A piece made 1 m longer past its chunk's east edge is caught, naming it.
    const c = MAP_CHUNKS.find((k) => piecesOf(k).some((p) => p.pts.length > 1))!;
    const p = piecesOf(c).find((q) => q.pts.length > 1)!;
    const st = c.streets[p.street]!;
    const line = [...st.line];
    line[line.length - 2] = c.bounds.maxX + 1;
    const longer = { ...c, streets: c.streets.map((s, i) => (i === p.street ? { ...s, line } : s)) };
    expect(piecesPast([longer])).toEqual([`${c.id} ${p.name} 1 m`]);
  });

  it("lays the kerb lines as the traffic's `offsetLine` does, to the bit", () => {
    for (const c of ROAD_CHAINS) for (const off of [-3.8, 2.2, 6.6]) expect(kerbLine(c.points, off), c.id).toEqual(offsetLine(c.points, off));
  });

  it("reads a street from its pieces near a place as the whole chain reads it (ADR-0115 B3c6c)", () => {
    // Each lot's view (the pieces within a kerb line's reach of its box) and the whole chain's, against the chain itself:
    // the same segment (its way to the bit) and the same point but for the last bits of a measure added up another way.
    const close = (got: LinePoint, want: LinePoint): boolean =>
      got.tx === want.tx && got.tz === want.tz && Math.abs(got.x - want.x) < 1e-9 && Math.abs(got.z - want.z) < 1e-9;
    const near = (b: { minX: number; maxX: number; minZ: number; maxZ: number }, p: LinePoint, r: number): boolean =>
      p.x > b.minX - r && p.x < b.maxX + r && p.z > b.minZ - r && p.z < b.maxZ + r;
    const counts = { axis: 0, kerb: 0, past: 0, nearest: 0 };
    const views = PARKING_LOTS().map((lot) => ({ box: lot.box, chains: localChainsNear(lot.box, KERB_LINE_REACH) }));
    // The kerb cars' reach: every kerb line's point within it of its chain's axis (its offset, and the centimetre it is rounded to).
    const offsets = ROAD_CHAINS.filter(kerbed).flatMap((c) => [kerbOffset(roadHalfWidth(c, 1)), kerbOffset(roadHalfWidth(turnedRound(c), 1))]);
    expect(Math.max(...offsets)).toBeGreaterThan(4);
    expect(Math.max(...offsets) + 0.01).toBeLessThanOrEqual(KERB_LINE_REACH);
    for (const chain of ROAD_CHAINS) {
      const len = polylineLength(chain.points);
      const xs = chain.points.map((p) => p[0]);
      const zs = chain.points.map((p) => p[1]);
      const whole = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
      const all = localChainsNear(whole, 1).find((c) => c.id === chain.id)!;
      expect(all.pieces.length, chain.id).toBeGreaterThan(0);
      const lines = kerbed(chain)
        ? [false, true].map((back) => {
            const off = kerbOffset(roadHalfWidth(back ? turnedRound(chain) : chain, 1));
            return { back, off, pts: offsetLine(back ? turnedRound(chain).points : chain.points, off) };
          })
        : [];
      const check = (view: LocalChain, box: typeof whole, r: number): void => {
        for (let s = -1; s < len + 3; s += 2.3) {
          const want = pointAt(chain.points, s);
          const got = view.at(s);
          // Where the chain runs within the reach of the box, its pieces there are read.
          if (got) expect(close(got, want), `${chain.id} ${s}`).toBe(true);
          else expect(near(box, want, r - 1e-6), `${chain.id} ${s}`).toBe(false);
          if (got) counts.axis++;
          else counts.past++;
          for (const k of lines) {
            const w = pointAt(k.pts, s);
            const g = view.kerbAt(k.back, k.off, s);
            if (g) expect(close(g, w), `${chain.id} ${k.back} ${s}`).toBe(true);
            else expect(near(box, w, r - 0.02), `${chain.id} ${k.back} ${s}`).toBe(false);
            if (g) counts.kerb++;
          }
        }
      };
      check(all, whole, 1);
      for (const v of views) {
        const c = v.chains.find((l) => l.id === chain.id);
        if (c) check(c, v.box, KERB_LINE_REACH);
      }
      // The nearest point of the whole chain, from every side of it.
      for (let i = 0; i < 24; i++) {
        const x = whole.minX - 15 + ((whole.maxX - whole.minX + 30) * ((i * 7) % 24)) / 23;
        const z = whole.minZ - 15 + ((whole.maxZ - whole.minZ + 30) * ((i * 5) % 24)) / 23;
        const want = projectOn(chain.points, x, z);
        const got = all.nearest(x, z);
        expect([got.d, got.side], `${chain.id} ${x},${z}`).toEqual([want.d, want.side]);
        expect(Math.abs(got.s - want.s), `${chain.id} ${x},${z}`).toBeLessThan(1e-9);
        counts.nearest++;
      }
    }
    for (const [what, n] of Object.entries(counts)) expect(n, what).toBeGreaterThan(1000);
  });
});
