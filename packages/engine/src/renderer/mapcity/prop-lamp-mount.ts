import { LAMP_PLINTH, LAMP_PLINTH_HALF } from "@seki/core";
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

/** The plinth's height over the crown (m, core's, as the solid's); its foot sinks `PLINTH_SINK` into the wall's cap. */
export const PLINTH = LAMP_PLINTH;
const PLINTH_SINK = 0.12;
/** The plinth's cap stands this far over its body (m); the cap is the core's `LAMP_PLINTH_HALF`, the solid's footprint. */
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

/** A lamp's model on a crown `wall` metres over the ground (0: the model as it is), telescoped at its `cut` over its plinth. */
export const onWall = (model: PropModel, wall: number, kind: keyof typeof LAMP_CUTS): PropModel => {
  if (wall <= 0) return model;
  const sink = new MeshSink();
  const cap = 2 * LAMP_PLINTH_HALF[kind]!;
  block(sink, 0, -PLINTH_SINK, 0, cap - 2 * CAP_MARGIN, PLINTH_SINK + PLINTH - 0.05, cap - 2 * CAP_MARGIN, CONCRETE);
  block(sink, 0, PLINTH - 0.05, 0, cap, 0.05, cap, CONCRETE_DARK);
  const base = sink.vertexCount;
  sink.append(model.sink);
  const { cut } = LAMP_CUTS[kind];
  const lift = (y: number): number => (y < cut ? y + PLINTH : y - wall);
  for (let i = base; i < sink.vertexCount; i++) sink.positions[i * 3 + 1] = lift(sink.positions[i * 3 + 1]!);
  const lights = model.lights.map((l): PropLight => ({ ...l, at: v3(l.at.x, lift(l.at.y), l.at.z) }));
  return { sink, lights };
};
