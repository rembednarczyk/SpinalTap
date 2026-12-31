import { doorPaneColor } from "../../../npr/door-panes";
import { shopWide } from "../../../npr/shop-fronts";
import type { MeshSink } from "../../mesh-sink";
import { wallDecoded } from "../door-slots";
import type { FacadeFrame } from "../facade-frame";
import { DOOR_FRAME, LEAF_TOP } from "../prop-door";
import { designOf, isFront } from "./assigned";
import type { FrontDoor } from "./family";
import { Front } from "./front";
import { Taken } from "./taken";

/**
 * The glass of the shops' doors on the fronts of 2077 (ADR-0143, the model street): the door is a prop of the street, whose own
 * glass and fanlight are one flat turquoise (`prop-door.ts`, the leaf `dr-shop`). A pane a hair before each shows the room of
 * the shop window the door stands in, as the clinic's door does (`npr/door-panes.ts`).
 */

/** Doors at least so wide are a shop's (m); how far before the wall the panes stand: over the glass (0.09), behind the leaf's rails (0.12). */
const SHOP_DOOR = { least: 2, out: 0.105 } as const;
/** The lights in the leaf `dr-shop`, as shares of its half width and its height. */
const LIGHTS = { half: 0.93, from: 0.622, to: 0.969 } as const;
/** Far off the door's middle: no steel arm hangs behind these panes, that is the clinic's. */
const NO_ARM = 100;

export const doorGlass = (fr: Front, doors: readonly FrontDoor[], lite: boolean): void => {
  if (!fr.f.style.shopfront) return;
  const { w } = fr;
  const { seed, bay } = wallDecoded(fr.f, w);
  const zero = -(w.a.x * (w.b.x - w.a.x) + w.a.z * (w.b.z - w.a.z)) / w.length;
  for (const d of doors) {
    if (d.width < SHOP_DOOR.least) continue;
    const pane = (half: number, y0: number, y1: number): void => {
      const [a, b, out] = [d.u - half, d.u + half, SHOP_DOOR.out];
      const color = doorPaneColor(zero, -out, Math.floor(d.u / (bay * shopWide(seed))));
      const uv = ([[a, y0], [b, y0], [b, y1], [a, y1]] as const).map(([u, y]) => [u + NO_ARM, y] as const);
      fr.face([[a, y0, out], [b, y0, out], [b, y1, out], [a, y1, out]], [0, 0, 1], [...color], { uv: uv as never, meta: fr.wallMeta });
      fr.keep("door-glass", a, b, y0, y1, 0, out);
    };
    const inner = d.width / 2 - DOOR_FRAME.side;
    const leaf = Math.min(d.height - DOOR_FRAME.lintel, LEAF_TOP);
    // A phone's procedural leaf has dark glass of its own: only the fanlight.
    if (!lite) pane(inner * LIGHTS.half, d.foot + leaf * LIGHTS.from, d.foot + leaf * LIGHTS.to);
    const [from, to] = [d.foot + leaf + 0.06, d.foot + d.height - DOOR_FRAME.lintel];
    if (to - from > (lite ? 0.2 : 0.04)) pane(inner, from, to);
  }
};

/** The same panes on a house of the table whose front of 2077 is not drawn (`?look=full` alone): its doors are the same. */
export const plainDoorGlass = (sink: MeshSink, f: FacadeFrame, lite: boolean): void => {
  const d = designOf(f);
  if (!d || !f.style.shopfront || d.doors.length === 0) return;
  const held = Taken.of(f, d, { threads: [], bridges: [] });
  f.walls.filter((w) => isFront(f, w)).forEach((w, front) => doorGlass(new Front(sink, f, w, held(w, front)), d.doors.filter((x) => x.front === front), lite));
};
