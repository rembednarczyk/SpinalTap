import { MeshSink } from "../mesh-sink";
import { block, paint, v3 } from "./prop-kit";
import type { PropLight, PropModel } from "./prop-lamps";

/**
 * A street lamp on a low wall's crown (G-1122, `lamp-mounts.ts` in core), as the lanterns on the
 * castle steps' balustrade: the lamp's own model on a plinth, its post shorter so its lights hang
 * as high over the pavement as those of the lamp standing on it. The model telescopes at `cut`, a
 * height on the plain shaft between its foot's rings and its head: what lies under the cut (the
 * foot, the collar, the lower ring) rises onto the plinth, what lies over it (the upper rings, the
 * arm, the lanterns) comes down by the wall's height, and the shaft across the cut is as much
 * shorter as both. The ink is drawn from the same mesh, so the outline and the body agree.
 */

/** The plinth's height over the crown (m), as a balustrade's pier stands over its rail; its foot sinks `PLINTH_SINK` into the wall's cap. */
export const PLINTH = 0.3;
const PLINTH_SINK = 0.12;
/** The plinth's margin round the lamp's foot (m), its least side (a retaining wall's cap is 0.46 m wide), and its cap's margin over it. */
const PLINTH_MARGIN = 0.05;
const PLINTH_SIDE = 0.5;
const CAP_MARGIN = 0.03;
/** The plain walls' concrete (`barrier-models.ts`): the pier is the wall's. */
const CONCRETE = paint("#8e8d88");
const CONCRETE_DARK = paint("#6f6e6a");

/** Where each standing lamp telescopes (m over its foot) and how wide its foot is (m): on its plain shaft, clear of every ring and arm by more than a wall and a plinth. */
export const LAMP_CUTS = {
  "lamp-pastoral": { cut: 2.1, foot: 0.48 },
  "lamp-candelabra": { cut: 2.0, foot: 0.62 },
  "lamp-modern-pole": { cut: 4.4, foot: 0.32 },
  "lamp-road": { cut: 3.4, foot: 0.36 },
  "lamp-park": { cut: 2.0, foot: 0.24 },
} as const;

/** A lamp's model on a crown `wall` metres over the ground (0: the model as it is), telescoped at `cut` over a plinth round its `foot`. */
export const onWall = (model: PropModel, wall: number, spec: { readonly cut: number; readonly foot: number }): PropModel => {
  if (wall <= 0) return model;
  const sink = new MeshSink();
  const side = Math.max(PLINTH_SIDE, spec.foot + 2 * PLINTH_MARGIN);
  block(sink, 0, -PLINTH_SINK, 0, side, PLINTH_SINK + PLINTH - 0.05, side, CONCRETE);
  block(sink, 0, PLINTH - 0.05, 0, side + 2 * CAP_MARGIN, 0.05, side + 2 * CAP_MARGIN, CONCRETE_DARK);
  const base = sink.vertexCount;
  sink.append(model.sink);
  const lift = (y: number): number => (y < spec.cut ? y + PLINTH : y - wall);
  for (let i = base; i < sink.vertexCount; i++) sink.positions[i * 3 + 1] = lift(sink.positions[i * 3 + 1]!);
  const lights = model.lights.map((l): PropLight => ({ ...l, at: v3(l.at.x, lift(l.at.y), l.at.z) }));
  return { sink, lights };
};
