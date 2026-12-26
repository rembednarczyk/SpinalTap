import type { StreetPropItem } from "@seki/core";
import { WORLD_SCENERY } from "@seki/sim";
import { type Span, findSpans, planNearCanyon } from "../src/renderer/mapcity/canyon-plan";
import { planCanyonSigns } from "../src/renderer/mapcity/canyon-signs";
import { planFrameSigns, planNearFrames } from "../src/renderer/mapcity/cell-plan";
import { type FacadeFrame, facadeFrame } from "../src/renderer/mapcity/facade-frame";
import type { PropSlot } from "../src/renderer/mapcity/facade-props";
import { planFronts2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { type Overhead } from "../src/renderer/mapcity/facade2077/taken";
import { withLandmark } from "../src/renderer/mapcity/landmarks";
import { curtainSpans, planNeonLines } from "../src/renderer/mapcity/neon-curtain";
import { bake, toWorld } from "../src/renderer/mapcity/prop-batch";
import { propModel } from "../src/renderer/mapcity/prop-models";
import { LAMP_SEED, MAP_SIGN_KIND } from "../src/renderer/mapcity/sign-plan";
import { MeshSink } from "../src/renderer/mesh-sink";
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

/** All of it, from spans whose cables are gone (`quiet`) and what hangs over the street in their stead. */
export const deptakThings = (frames: readonly FacadeFrame[], quiet: (s: Span) => Span, over: (spans: readonly Span[]) => Overhead): { readonly things: readonly Thing[]; readonly slots: readonly PropSlot[] } => {
  const { entries } = clinicCell();
  const g = entries.drawnGround;
  const spans = frames.flatMap((f) => findSpans(f, entries.acrossAt)).map(quiet);
  const curtains = frames.flatMap((f) => curtainSpans(f, findSpans(f, entries.acrossAt, g), entries.acrossAt, g));
  const fronts = planFronts2077(frames, false, over(spans));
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
