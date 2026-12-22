import { BARRIER_THICKNESS, LAMP_PIER, LAMP_SEEDS, lampMount, lampPier, lampPierHalf } from "@seki/core";
import { MeshSink } from "../mesh-sink";
import { wallColour } from "./barrier-models";
import { block, v3 } from "./prop-kit";
import type { PropLight, PropModel } from "./prop-lamps";

/**
 * A street lamp on a low wall's crown (G-1122, `lamp-mounts.ts` in core), as the lanterns on the
 * castle steps' balustrade stand on its piers: the wall widened into a pier from the ground up, in
 * its own material, a few centimetres out of its faces under a thin cap (core's `LAMP_PIER`; its top
 * over the highest crown under it, in the lamp's variant, `lampPier`), and the lamp's post straight
 * out of the cap, its own pedestal left off, so one base carries it, not a pedestal on a plinth
 * (the curator's review of #1408). The post is shorter, so the lights hang as
 * high over the pavement as those of the lamp on the ground: the model telescopes at `cut`, a height
 * on its plain shaft between its foot and its head; what lies under the cut (the collar, the lower
 * ring) comes onto the cap, what lies over it (the upper rings, the arm, the lanterns) comes down by
 * the wall's height. The ink is drawn from the same mesh, so the outline and the body agree.
 */

/** The pier's foot this far under the ground at the lamp's point (m), as a wall's (`barrier-models.ts`): on a slope it still meets the ground. */
const SINK = 0.3;

/**
 * Where each standing lamp telescopes (m over its foot), on its plain shaft clear of every ring and
 * arm by more than a wall, and the top of its own pedestal (`foot`, m): the parts wholly under it
 * (the pastoral's cast foot, the candelabrum's pedestal and its cap, the poles' footings) are what
 * the pier takes the place of; the pastoral's collar over it stays, on the cap.
 */
export const LAMP_CUTS = {
  "lamp-pastoral": { cut: 2.1, foot: 0.55 },
  "lamp-candelabra": { cut: 2.0, foot: 0.56 },
  "lamp-modern-pole": { cut: 4.4, foot: 0.4 },
  "lamp-road": { cut: 3.4, foot: 0.35 },
  "lamp-park": { cut: 2.0, foot: 0.4 },
} as const;

/** A sink without the triangles wholly under `foot` (a lamp's own pedestal), and without their vertices. */
const withoutFoot = (src: MeshSink, foot: number): MeshSink => {
  const out = new MeshSink();
  const n = src.vertexCount;
  const arrays = [
    [out.positions, src.positions],
    [out.normals, src.normals],
    [out.colors, src.colors],
    [out.uvs, src.uvs],
    [out.uvs2, src.uvs2],
    [out.uvs3, src.uvs3],
  ] as const;
  const kept = new Map<number, number>();
  const take = (i: number): number => {
    let j = kept.get(i);
    if (j === undefined) {
      j = kept.size;
      kept.set(i, j);
      for (const [to, from] of arrays) {
        const k = from.length / n;
        for (let c = 0; c < k; c++) to.push(from[i * k + c]!);
      }
    }
    return j;
  };
  const under = (i: number): boolean => src.positions[i * 3 + 1]! <= foot + 1e-6;
  for (let t = 0; t + 2 < src.indices.length; t += 3) {
    const tri = [src.indices[t]!, src.indices[t + 1]!, src.indices[t + 2]!];
    if (tri.every(under)) continue;
    for (const i of tri) out.indices.push(take(i));
  }
  return out;
};

/** A lamp's model on the wall its shape holds (its variant over the seed, `shapeOf`; 0: the model as it is), on the wall's pier. */
export const onWall = (model: PropModel, shape: number, kind: keyof typeof LAMP_CUTS): PropModel => {
  const wall = lampMount(shape * LAMP_SEEDS);
  if (wall <= 0) return model;
  const pier = lampPier(shape * LAMP_SEEDS);
  const sink = new MeshSink();
  const [face, coping] = wallColour({ kind: pier.host, material: pier.material });
  const body = BARRIER_THICKNESS[pier.host] + 2 * LAMP_PIER.face;
  const cap = 2 * lampPierHalf(pier.host);
  const capY = pier.top - LAMP_PIER.cap;
  block(sink, 0, -wall - SINK, 0, body, wall + SINK + capY, body, face);
  block(sink, 0, capY, 0, cap, LAMP_PIER.cap, cap, coping);
  const { cut, foot } = LAMP_CUTS[kind];
  const base = sink.vertexCount;
  sink.append(withoutFoot(model.sink, foot));
  const lift = (y: number): number => (y < cut ? y + pier.top - foot : y - wall);
  for (let i = base; i < sink.vertexCount; i++) sink.positions[i * 3 + 1] = lift(sink.positions[i * 3 + 1]!);
  const lights = model.lights.map((l): PropLight => ({ ...l, at: v3(l.at.x, lift(l.at.y), l.at.z) }));
  return { sink, lights };
};
