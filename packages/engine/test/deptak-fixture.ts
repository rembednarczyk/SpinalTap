import type { StreetPropItem } from "@seki/core";
import { WORLD_SCENERY } from "@seki/sim";
import { findSpans, planNearCanyon } from "../src/renderer/mapcity/canyon-plan";
import { planCanyonSigns } from "../src/renderer/mapcity/canyon-signs";
import { planFrameSigns, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { type FacadeFrame, facadeFrame } from "../src/renderer/mapcity/facade-frame";
import type { PropSlot } from "../src/renderer/mapcity/facade-props";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { overheadOf } from "../src/renderer/mapcity/facade2077/taken";
import { withLandmark } from "../src/renderer/mapcity/landmarks";
import { quietSpans } from "../src/renderer/mapcity/lantern-lines";
import { curtainSpans, planNeonLines } from "../src/renderer/mapcity/neon-curtain";
import { bake, toWorld } from "../src/renderer/mapcity/prop-batch";
import { propModel } from "../src/renderer/mapcity/prop-models";
import { LAMP_SEED, MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { MeshSink, type Vec } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";

/** What stands and hangs over the deptak round the clinic with the full look (ADR-0143 P3b-3), as the game draws it: for what hangs new over it to keep clear of. */

export interface Thing {
  readonly what: "walls" | "signs" | "billboards" | "lines" | "trees" | "props";
  readonly sink: MeshSink;
}
const inside = (x: number, z: number): boolean => x > 225 && x < 425 && z > -125 && z < -40;

/** The buildings along it. */
export const deptakFrames = (): readonly FacadeFrame[] => {
  const { entries } = clinicCell();
  return [...entries.buildings.entries()].filter(([, e]) => inside(e.at.x, e.at.z))
    .map(([id, e]) => withLandmark(facadeFrame(entries.building(id, e), entries.neighbourAt, entries.neighboursNear, entries.mapEdgeAt), e.landmark, false));
};

/** Kinds of the sign mesh that are light in the air or on the paving, nothing one can hang through. */
const AIR: ReadonlySet<number> = new Set([MAP_SIGN_KIND.reflection, MAP_SIGN_KIND.beam, MAP_SIGN_KIND.mist]);
/** The solid part of a sign mesh: no beams, mist, streaks or blooms. */
const solidSigns = (all: MeshSink): MeshSink => {
  const out = new MeshSink();
  out.positions.push(...all.positions);
  for (let i = 0; i < all.indices.length; i += 3) {
    const v = all.indices[i]!;
    const kind = Math.round(all.uvs2[v * 2 + 1]!) % 16;
    if (AIR.has(kind) || (kind === MAP_SIGN_KIND.tube && Math.round(all.uvs2[v * 2]!) === LAMP_SEED)) continue;
    out.indices.push(...all.indices.slice(i, i + 3));
  }
  return out;
};

/** All of it but the fans of lanterns, and the places of the props on the walls, whose models the game loads. */
export const deptakThings = (frames: readonly FacadeFrame[]): { readonly things: readonly Thing[]; readonly slots: readonly PropSlot[] } => {
  const { entries } = clinicCell();
  const g = entries.drawnGround;
  const spans = quietSpans(frames.flatMap((f) => findSpans(f, entries.acrossAt)));
  const curtains = frames.flatMap((f) => curtainSpans(f, findSpans(f, entries.acrossAt, g), entries.acrossAt, g));
  const fronts = planFronts2077(frames, false, overheadOf(spans, g));
  const slots: PropSlot[] = [];
  const walls = new MeshSink(fronts.sink);
  planNearFrames(walls, frames, false, undefined, () => [], fronts.built);
  planNearFrames(new MeshSink(), frames, false, (s) => slots.push(s) > 0, () => [], fronts.built);
  const signs = new MeshSink();
  planFrameSigns(signs, frames, () => 0, g);
  planCanyonSigns(signs, frames, spans, false, true, curtains);
  const boards = new MeshSink();
  planNearCanyon(boards, spans, false, g);
  const lines = new MeshSink();
  planNeonLines(lines, curtains, false);
  const [trees, props] = [new MeshSink(), new MeshSink()];
  for (const { view, at } of WORLD_SCENERY) {
    if (view.kind !== "street-props") continue;
    const items = view.items.filter((i: StreetPropItem) => inside(i.x + at.x, i.z + at.z) && i.prop !== "figure" && i.prop !== "room-detail");
    for (const w of toWorld(items, at)) bake(w.prop === "tree" ? trees : props, propModel(w.prop, w.shape).sink, w);
  }
  return { things: [{ what: "walls", sink: walls }, { what: "signs", sink: solidSigns(signs) }, { what: "billboards", sink: boards }, { what: "lines", sink: lines }, { what: "trees", sink: trees }, { what: "props", sink: props }], slots };
};

type P3 = readonly [number, number, number];
const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** How far a point is from a triangle (Ericson, Real-Time Collision Detection, 5.1.5). */
export const toTriangle = (p: P3, [a, b, c]: readonly [P3, P3, P3]): number => {
  const [ab, ac, ap, bp, cp] = [sub(b, a), sub(c, a), sub(p, a), sub(p, b), sub(p, c)];
  const [d1, d2, d3, d4, d5, d6] = [dot(ab, ap), dot(ac, ap), dot(ab, bp), dot(ac, bp), dot(ab, cp), dot(ac, cp)];
  const at = (v: number, w: number): number => Math.hypot(...[0, 1, 2].map((k) => a[k]! + ab[k]! * v + ac[k]! * w - p[k]!));
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const [vc, vb, va] = [d1 * d4 - d3 * d2, d5 * d2 - d1 * d6, d3 * d6 - d5 * d4];
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  if (va <= 0 && d4 >= d3 && d5 >= d6) {
    const w = (d4 - d3) / (d4 - d3 + d5 - d6);
    return at(1 - w, w);
  }
  const k = 1 / (va + vb + vc);
  return at(vb * k, vc * k);
};

/** The things' triangles by the metre of the plan they stand over. */
export class Soup {
  private readonly bins = new Map<string, { readonly what: string; readonly t: readonly [P3, P3, P3] }[]>();
  constructor(things: readonly Thing[], over: number) {
    for (const { what, sink } of things) for (let i = 0; i < sink.indices.length; i += 3) {
      const t = [0, 1, 2].map((k) => { const v = sink.indices[i + k]! * 3; return [sink.positions[v]!, sink.positions[v + 1]!, sink.positions[v + 2]!] as const; }) as unknown as readonly [P3, P3, P3];
      if (Math.max(t[0][1], t[1][1], t[2][1]) < over) continue;
      const [x0, x1, z0, z1] = [Math.min(t[0][0], t[1][0], t[2][0]), Math.max(t[0][0], t[1][0], t[2][0]), Math.min(t[0][2], t[1][2], t[2][2]), Math.max(t[0][2], t[1][2], t[2][2])].map(Math.floor) as [number, number, number, number];
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const key = `${x}:${z}`;
        const bin = this.bins.get(key);
        if (bin) bin.push({ what, t });
        else this.bins.set(key, [{ what, t }]);
      }
    }
  }

  /** What comes nearer than `r` (up to a metre) to a point, or null. */
  near({ x, y, z }: Vec, r: number): string | null {
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (let k = Math.floor(z - r); k <= Math.floor(z + r); k++) {
      for (const { what, t } of this.bins.get(`${i}:${k}`) ?? []) {
        if (Math.min(t[0][1], t[1][1], t[2][1]) > y + r || Math.max(t[0][1], t[1][1], t[2][1]) < y - r) continue;
        if (toTriangle([x, y, z], t) < r) return what;
      }
    }
    return null;
  }
}
