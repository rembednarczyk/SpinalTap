import { describe, expect, it } from "vitest";
import type { Level, Pt } from "../src/renderer/mapcity/superstructure/frame";
import type { Pane } from "../src/renderer/mapcity/superstructure/load";
import { superFront } from "../src/renderer/mapcity/superstructure/frame";
import type { SuperType } from "../src/renderer/mapcity/superstructure/colors";
import { EXTREMES, type House, built, extreme, houses } from "./superstructure-kinds";
import { LIT, LOAD, OVERHANG, QUIET, SAME_PANES, drawn, litShare, loadOf, longestRun, tooFarOut, tooHigh } from "./superstructure-load";

/** What the superstructures of 2077 are (ADR-0143, P3b): they stand, keep to their house, cost what they may and have one heart of light. */

const NEAR: readonly Level[] = ["full", "medium"];
const ALL: readonly Level[] = [...NEAR, "far"];
const of = (type: SuperType): House => houses().find((h) => h.d.type === type)!;
const clean = { unsupported: [], hanging: [], long: [], free: [] };

describe("the check of what carries what", () => {
  const PLAIN = [0.5, 0.5, 0.5] as const;
  /** A deck over the roof on two walls `gap` under it, `aside` metres short of its left edge, `span` apart. */
  const deckOn = ({ gap = 0, aside = 0, span = 2, foot = 0 }) => drawn(12, "full", (fr) => {
    for (const u of [2 + aside, 2 + aside + span]) fr.bears("post", () => fr.box(u - 0.1, u + 0.1, foot, 3 - gap, -2, 0, PLAIN));
    fr.layer(2, 2.1 + aside + span, -2, 0, 3, 3.2);
  }).ledger;

  it("wants something within 1.6 m under each point of a storey, and no lower than 0.1 m under it", () => {
    // The deck's first row of points stands 5 cm in from its edge, a post is 0.1 m thick on each side.
    expect(loadOf(deckOn({ aside: 1.55 + 0.15 })).unsupported).toEqual([]);
    expect(loadOf(deckOn({ aside: 1.65 + 0.15 })).unsupported.length).toBeGreaterThan(0);
    expect(loadOf(deckOn({ gap: 0.09 })).unsupported).toEqual([]);
    expect(loadOf(deckOn({ gap: 0.11 })).unsupported.length).toBeGreaterThan(0);
    expect(LOAD).toMatchObject({ touch: 0.1, reach: 1.6, span: 8.1, free: 1.2, trussSpan: 20 });
  });

  it("wants a way down to the roof from every piece and storey", () => {
    expect(loadOf(deckOn({}))).toMatchObject(clean);
    expect(loadOf(deckOn({ foot: 0.09 })).hanging).toEqual([]);
    expect(loadOf(deckOn({ foot: 0.11 })).hanging).toEqual(["post", "post", "storey at 3.00"]);
  });

  /** A beam from 0 to `length` along the street on posts at these places, a bracket up to `under`. */
  const beamOn = (length: number, posts: readonly number[], kind = "girder", under?: number) => loadOf(drawn(12, "full", (fr) => {
    for (const u of posts) fr.bears("post", () => fr.box(u - 0.05, u + 0.05, 0, 3, -1.1, -0.9, PLAIN));
    fr.bears(kind, () => fr.box(0, length, 3, 3.3, -1.1, -0.9, PLAIN));
    if (under !== undefined) fr.bears("bracket", () => fr.beam([posts.at(-1)!, 1.6, -1], [under, 3, -1], 0.1, 0.1, PLAIN));
  }).ledger);

  it("lets a beam span 8.1 m between two posts, a truss twenty", () => {
    // A post holds the beam over its own 0.1 m and a hand's breadth on either side.
    const span = (gap: number, kind?: string) => beamOn(gap + 0.4, [0.05, gap + 0.35], kind).long;
    for (const [gap, kind] of [[8.0, "girder"], [19.9, "truss"], [8.2, "truss"]] as const) expect(span(gap, kind), `${kind} ${gap}`).toEqual([]);
    for (const [gap, kind] of [[8.2, "girder"], [20.1, "truss"]] as const) expect(span(gap, kind), `${kind} ${gap}`).toEqual([`${kind}: ${gap.toFixed(2)} m`]);
  });

  it("lets no more than 1.2 m of a beam stick out free: past that a bracket holds its outer half", () => {
    const out = (free: number, under?: number) => beamOn(4 + 0.05 + 0.1 + free, [0.1, 4], "girder", under).free;
    expect(out(1.15)).toEqual([]);
    expect(out(1.25)).toHaveLength(1);
    expect(out(2, 5.2)).toEqual([]);
    expect(out(2, 4.3)).toHaveLength(1);
  });

  it("finds the ledge past 0.95 m over the street, and what stands over the building's rise", () => {
    const at = (w: number, v: number, over = false) => drawn(12, "full", (fr) => fr.part("wall", over).box(0, 1, 0, v, -1, w, PLAIN)).ledger.corners;
    expect(OVERHANG).toBe(0.95);
    expect(tooFarOut(at(0.94, 1))).toBe(0);
    expect(tooFarOut(at(0.96, 1))).toBeGreaterThan(0);
    expect(tooHigh(at(0, 6), 6)).toBe(0);
    expect(tooHigh(at(0, 6.01), 6)).toBeGreaterThan(0);
    expect(tooHigh(at(0, 6.01, true), 6)).toBe(0);
  });

  it("counts panes alike side by side, and the lit field a street sees", () => {
    const pane: Pane = { room: "hall", color: "#ffc862", strength: 0.9 };
    const row = (n: number) => [...Array.from({ length: n }, () => pane), { ...pane, strength: 0.7 }, pane];
    expect(SAME_PANES).toBe(5);
    expect(longestRun(row(5))).toBe(5);
    expect(longestRun(row(6))).toBe(6);
    expect(QUIET).toBe(0.05);
    const lit = (share: number, glow = 1) => litShare(drawn(10, "full", (fr) => fr.part("pane").quad([0, 0, 0], [10 * share, 0, 0], [10 * share, 10, 0], [0, 10, 0], [1, 1, 1], { glow })).ledger.lit, 10, 10);
    expect(lit(0.049)).toBeLessThan(QUIET);
    expect(lit(0.051)).toBeGreaterThan(QUIET);
    expect(lit(0.051, 0.5)).toBe(0);
    expect(lit(0.051, 0.52)).toBeGreaterThan(QUIET);
  });
});

/** The bearing pieces of each type, near on a computer. */
const KINDS: Readonly<Record<SuperType, readonly string[]>> = {
  arkada: ["bracket", "girder", "post"], golebnik: ["girder", "leg"], warsztat: ["crane", "girder", "post", "strut"], kapsuly: ["frame", "girder", "post", "shelf"],
  nawis: ["beam", "side strut", "strut"], jarzmo: ["block beam", "cross girder", "rod", "strut", "truss", "web", "yoke girder", "yoke post"],
  akwedukt: ["arch", "beam", "great bracket", "pier", "saddle", "side arch"], wodociag: ["bracket", "girder", "post"],
};
/** Pieces the rest stands without: the crane's arm carries its hook, the yoke's front truss ties its two girders, the capsules' girders the one pulled out, which its shelf holds as well, and a bare frame goes round their empty cell. */
const SPARE = new Set(["warsztat crane", "jarzmo yoke girder", "jarzmo truss", "kapsuly girder", "kapsuly frame"]);
/** The bearing pieces on a phone, how many of each kind: some carry nothing there that another would not (the overhang's side struts), and are missed by the eye alone. */
const PLAIN: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  w67499280: { beam: 3, strut: 4, "side strut": 2 }, w67499274: { leg: 4, girder: 2 }, w67499276: { crane: 1, strut: 1 }, w67499277: { bracket: 4 },
  w67499278: { "yoke post": 4, "yoke girder": 2, strut: 2, truss: 3, "cross girder": 5, rod: 10, "block beam": 5 },
  w66330644: { pier: 6, arch: 3, "side arch": 2, beam: 5, saddle: 2, "great bracket": 2 }, w66330638: { girder: 2, post: 4, shelf: 4 },
  w67498760: { post: 12, girder: 6, bracket: 6 }, r1156579: { bracket: 5 },
};

describe("the superstructures of 2077 (ADR-0143, P3b)", () => {
  it("stand, on the nine houses, near and on a phone", { timeout: 20_000 }, () => {
    for (const h of houses()) for (const level of NEAR) {
      const r = loadOf(built(h, level).ledger);
      expect(r, `${h.d.id} ${level}`).toMatchObject(clean);
      expect(r.tried, `${h.d.id} ${level}`).toBeGreaterThan(200);
    }
  });

  it("stand at the ends of what each type is made for", { timeout: 30_000 }, () => {
    for (const e of EXTREMES) for (const level of NEAR) expect(loadOf(extreme(e, level).ledger), `${e.name} ${level}`).toMatchObject(clean);
  });

  it("fall without any one kind of the pieces that carry them", { timeout: 30_000 }, () => {
    for (const [type, kinds] of Object.entries(KINDS) as [SuperType, readonly string[]][]) {
      const { ledger } = built(of(type), "full");
      const own = [...new Set(ledger.bearings.map((b) => b.kind))];
      if (type !== "arkada") expect(own.sort(), type).toEqual(kinds);
      for (const kind of kinds) {
        if (SPARE.has(`${type} ${kind}`)) continue;
        const r = loadOf(ledger, (b) => b.kind === kind);
        expect(r.unsupported.length + r.hanging.length + r.long.length + r.free.length, `${type} without: ${kind}`).toBeGreaterThan(0);
      }
    }
  });

  it("keep each kind of bearing piece on a phone, those the rest would stand without as well", () => {
    for (const h of houses()) {
      const n: Record<string, number> = {};
      for (const b of built(h, "medium").ledger.bearings) n[b.kind] = (n[b.kind] ?? 0) + 1;
      expect(n, h.d.id).toEqual(PLAIN[h.d.id]);
    }
  });

  it("lay the dark slope by the cornice under their lowest floor, not through it", () => {
    let slopes = 0;
    for (const h of houses()) {
      const { corners, layers } = built(h, "full").ledger;
      const slope = corners.filter((c) => c.part === "slope").map((c) => c.p[1]);
      if (!slope.length) continue;
      slopes++;
      expect(Math.max(...slope), h.d.id).toBeLessThan(Math.min(...layers.map((l) => l.v0).filter((v) => v > 0)));
    }
    expect(slopes).toBe(6);
  });

  it("draw the sky's cold line on the edges of the five that hang or loom over the street, dim but no dimmer than a night shows", () => {
    // Of the line's own light (`COLD` at 0.26 to 0.4): under a fifth it is lost on the night sky, over a half it reads as a lamp.
    for (const [level, types] of [["full", ["nawis", "jarzmo", "akwedukt", "kapsuly", "wodociag"]], ["medium", ["nawis", "jarzmo", "kapsuly", "wodociag"]]] as const) for (const h of houses()) {
      const rims = built(h, level).ledger.lit.filter((l) => l.part === "rim").map((l) => Math.max(...l.colors.flat()));
      expect(rims.length > 0, `${h.d.id} ${level}`).toBe((types as readonly string[]).includes(h.d.type));
      if (!rims.length) continue;
      expect(Math.min(...rims), `${h.d.id} ${level}`).toBeGreaterThan(0.19);
      expect(Math.max(...rims), `${h.d.id} ${level}`).toBeGreaterThan(0.24);
      expect(Math.max(...rims), `${h.d.id} ${level}`).toBeLessThan(0.45);
    }
  });

  it("keep the overhang's four struts on every edge of its storeys, as steep as they step out", () => {
    const { ledger } = built(of("nawis"), "full");
    const struts = ledger.bearings.filter((b) => b.kind === "strut");
    expect(struts).toHaveLength(4);
    const storeys = ledger.layers.slice(-4);
    expect(storeys).toHaveLength(4);
    /** Where a strut is out at height v, by its middle. */
    const at = (tris: readonly (readonly Pt[])[], v: number, k: 0 | 2): number => {
      const pts = tris.flat();
      const ends = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))] as const;
      const mean = (e: number): number => {
        const near = pts.filter((p) => Math.abs(p[1] - e) < 0.35);
        return near.reduce((s, p) => s + p[k], 0) / near.length;
      };
      return mean(ends[0]) + ((mean(ends[1]) - mean(ends[0])) * (v - ends[0])) / (ends[1] - ends[0]);
    };
    for (const l of storeys.slice(1)) for (const s of struts) {
      // Right under the storey's front beam, never behind it by more than half a strut and its beam.
      const behind = l.w1 - at(s.triangles, l.v0, 2);
      expect(behind).toBeGreaterThan(-0.1);
      expect(behind).toBeLessThan(1.3);
      expect(at(s.triangles, l.v0, 0)).toBeGreaterThan(l.u0);
      expect(at(s.triangles, l.v0, 0)).toBeLessThan(l.u1);
    }
  });

  it("keep three metres of air under the yoke's block, hung on three rows of rods where it is wider than eight", () => {
    for (const { front, n, rows } of [{ front: 14, n: 8, rows: 3 }, { front: 8.8, n: 4, rows: 2 }, { front: 0, n: 6, rows: 2 }]) {
      const e = EXTREMES.find((x) => x.name.startsWith("jarzmo") && x.front === front);
      const { ledger } = e ? extreme(e, "full") : built(of("jarzmo"), "full");
      const block = ledger.layers;
      expect(Math.min(...block.map((l) => l.v0))).toBeGreaterThanOrEqual(3);
      const across = new Set(ledger.bearings.filter((b) => b.kind === "rod").map((b) => Math.round(Math.min(...b.triangles.flat().map((p) => p[0])) * 100)));
      expect(across.size, `${n} storeys`).toBe(rows);
    }
  });

  it("come no more than 0.95 m out, and nothing but masts and small tanks stands over the rise", () => {
    for (const h of houses()) for (const level of ALL) {
      const { corners } = built(h, level).ledger;
      expect(tooFarOut(corners), `${h.d.id} ${level}`).toBe(0);
      expect(tooHigh(corners, h.f.b.rise!), `${h.d.id} ${level}`).toBe(0);
      // They use what they rise: the block's outline in the city is no lower than the tiers it stands for by half a storey.
      expect(Math.max(...corners.filter((c) => !c.over).map((c) => c.p[1])), `${h.d.id} ${level}`).toBeGreaterThan(h.f.b.rise! - 1.5);
    }
    for (const e of EXTREMES) for (const level of ALL) {
      const { corners } = extreme(e, level).ledger;
      expect(tooFarOut(corners), `${e.name} ${level}`).toBe(0);
      expect(tooHigh(corners, e.rise), `${e.name} ${level}`).toBe(0);
    }
  });

  it("stay on their house: within its outline, but for what comes out over the street", () => {
    for (const h of houses()) for (const level of ALL) {
      const out = built(h, level).ledger.corners.map((c) => ({ part: c.part, by: past(h, c.p) })).filter((c) => c.by > 0.03);
      expect(out.slice(0, 5), `${h.d.id} ${level}`).toEqual([]);
    }
  });

  it("cost no more than 8500 triangles near, 145 a house on a phone and 70 from afar", () => {
    const sum = (level: Level) => houses().map((h) => built(h, level).ledger.triangles);
    const total = (n: readonly number[]) => n.reduce((a, b) => a + b, 0);
    expect(total(sum("full"))).toBeLessThanOrEqual(8500);
    expect(Math.max(...sum("full"))).toBeLessThanOrEqual(1400);
    expect(Math.max(...sum("medium"))).toBeLessThanOrEqual(145);
    expect(Math.max(...sum("far"))).toBeLessThanOrEqual(70);
    expect(total(sum("medium"))).toBeGreaterThan(total(sum("far")) * 2);
    expect(Math.min(...sum("full"))).toBeGreaterThan(400);
    // What the ledger counts is what the meshes hold.
    for (const h of houses()) for (const level of ALL) {
      const { ledger, solid, signs } = built(h, level);
      expect((solid.indices.length + signs.indices.length) / 3, `${h.d.id} ${level}`).toBe(ledger.triangles);
    }
  });

  it("have one heart of light, no two of its neighbouring panes a row of the same", () => {
    for (const h of houses()) for (const level of NEAR) {
      const { panes, lit } = built(h, level).ledger;
      const heart = h.d.heart(h.f.b.rise!);
      const share = litShare(lit, superFront(h.f)!.length, h.f.b.rise!);
      const name = `${h.d.id} ${level}`;
      if (heart === null) {
        // A quiet house: at most four small windows with somebody behind them, none of them on a phone or from afar.
        expect(panes.length, name).toBeLessThanOrEqual(level === "full" ? 4 : 0);
        expect(panes.length > 0, name).toBe(level === "full");
        for (const p of panes) expect(h.d.lesser, name).toContain(p.room);
        expect(share, name).toBeLessThan(QUIET);
        continue;
      }
      const own = panes.filter((p) => p.room === heart);
      expect(own.length, name).toBeGreaterThanOrEqual(level === "full" ? 3 : 1);
      expect(new Set(own.map((p) => p.color)).size, name).toBeGreaterThanOrEqual(2);
      expect(longestRun(own), name).toBeLessThanOrEqual(SAME_PANES);
      for (const p of panes) expect([heart, ...h.d.lesser], name).toContain(p.room);
      expect(share, name).toBeGreaterThan(QUIET);
    }
  });

  it("light nothing past the heart, the lesser rooms and the named small lights", () => {
    const small = new Set(["lamp", "neon line", "warning light", "gauge"]);
    for (const h of houses()) for (const level of ALL) {
      const rooms = new Set([h.d.heart(h.f.b.rise!), ...h.d.lesser]);
      const { lit } = built(h, level).ledger;
      for (const { part, colors } of lit) if (Math.max(...colors.flat()) > LIT) expect(rooms.has(part) || small.has(part), `${h.d.id} ${level}: ${part}`).toBe(true);
    }
  });
});

/** How far a point stands past its house: past the outline, or before the front past what may come out over the street (m). */
const past = ({ f }: House, [u, , w]: Pt): number => {
  const front = superFront(f)!;
  const [ax, az] = [(front.b.x - front.a.x) / front.length, (front.b.z - front.a.z) / front.length];
  const at = { x: front.a.x + ax * u + front.nx * w, z: front.a.z + az * u + front.nz * w };
  const { ring } = f.b;
  let [inside, best] = [false, Infinity];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    if (a.z > at.z !== b.z > at.z && at.x < ((b.x - a.x) * (at.z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const t = Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(at.x - a.x - dx * t, at.z - a.z - dz * t));
  });
  if (inside) return 0;
  // Before the front the street begins: there the overhang counts alone, and how far past the front's ends.
  return w > 0 ? Math.max(0, -u, u - front.length) : best;
};
