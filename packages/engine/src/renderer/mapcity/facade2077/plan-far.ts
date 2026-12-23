import type { MeshSink } from "../../mesh-sink";
import type { FacadeFrame } from "../facade-frame";
import { designOf, isFront } from "./assigned";
import { crownOutline } from "./crown-outline";
import { type Block, Front } from "./front";
import { frontColors } from "./family";
import { STORY } from "./story";
import { flue, openPane } from "./story-parts";
import { Taken } from "./taken";
import { wallGrid } from "./window-grid";

/** The fronts of 2077 from afar (ADR-0143, P3a-2): their crowns' outlines over the plain blocks, as the phone has them near; nothing on the walls. */
export const planFarFacade2077 = (sink: MeshSink, f: FacadeFrame): readonly Block[] => {
  const d = designOf(f);
  if (!d) return [];
  const story = STORY[d.id];
  return f.walls.filter((w) => isFront(f, w)).flatMap((w, i) => {
    const g = wallGrid(f, w);
    if (!g) return [];
    const fr = new Front(sink, f, w, new Taken([]));
    const colors = frontColors(f, d);
    crownOutline(fr, f, d, colors, g.bay, true);
    if (i === 0 && story?.flue) flue(fr, story.flue, colors, true);
    if (i === 0 && story?.open) openPane(fr, story.open.u);
    return fr.blocks;
  });
};
