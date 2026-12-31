import { DOOR_PANES, SHOP_PANES, doorPaneColor } from "../../../npr/door-panes";
import { shopWide } from "../../../npr/shop-fronts";
import { type MeshSink, type Rgba, hexColor } from "../../mesh-sink";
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
 * the shop window the door stands in, as the clinic's door does (`npr/door-panes.ts`). On a phone it is one pane over the whole
 * door, its leaf painted on it: no triangle more than a pane of the fanlight alone.
 */

/** Doors at least so wide are a shop's (m); how far before the wall the panes stand: over the glass (0.09), behind the leaf's rails (0.12). */
const SHOP_DOOR = { least: 2, out: 0.105 } as const;
/** Fanlights at least so high have two bars upright (m): the Siec's was one flat plate of light. */
const BARRED = 1.05;
/** The lights in the leaf `dr-shop`, as shares of its half width and its height. */
const LIGHTS = { half: 0.93, from: 0.622, to: 0.969 } as const;
/**
 * The leaf under its lights is one smooth plate: a plinth, the line between its two halves and on each half two fields, every one in a
 * dark line. How far before the wall, a hair before the leaf's rails; the plinth from and to over the door's foot; how far a field keeps
 * off the edges and the other field, and how wide its line is (m).
 */
const FIELDS = { out: 0.126, over: 0.002, plinth: [0.03, 0.28], off: 0.07, line: 0.025 } as const;
const [LINE, FIELD, PLINTH] = ["#262a36", "#4d5468", "#343949"].map((c) => hexColor(c)) as [Rgba, Rgba, Rgba];

/** Not kept as the front's own: they lie on the door itself, which all that hangs on the wall keeps off. The fields of a leaf `inner` metres to each side of the door's middle and `high` up to its lights. */
const fields = (fr: Front, d: FrontDoor, inner: number, high: number): void => {
  const flat = (u0: number, u1: number, y0: number, y1: number, color: Rgba, over = 0): void => {
    const [a, b, y, z, out] = [d.u + u0, d.u + u1, d.foot + y0, d.foot + y1, FIELDS.out + over];
    fr.face([[a, y, out], [b, y, out], [b, z, out], [a, z, out]], [0, 0, 1], color);
  };
  const { plinth, off, line, over } = FIELDS;
  flat(-inner, inner, plinth[0], plinth[1], PLINTH);
  flat(-line / 2, line / 2, plinth[1], high, LINE);
  const each = (high - plinth[1] - 3 * off) / 2;
  for (const side of [-1, 1]) for (const k of [0, 1]) {
    const [a, b] = side < 0 ? [-inner + off, -off] : [off, inner - off];
    const y = plinth[1] + off + k * (each + off);
    flat(a, b, y, y + each, LINE);
    flat(a + line, b - line, y + line, y + each - line, FIELD, over);
  }
};

export const doorGlass = (fr: Front, doors: readonly FrontDoor[], lite: boolean): void => {
  if (!fr.f.style.shopfront) return;
  const { w } = fr;
  const { seed, bay } = wallDecoded(fr.f, w);
  const zero = -(w.a.x * (w.b.x - w.a.x) + w.a.z * (w.b.z - w.a.z)) / w.length;
  for (const d of doors) {
    if (d.width < SHOP_DOOR.least) continue;
    const inner = d.width / 2 - DOOR_FRAME.side;
    const leaf = Math.min(d.height - DOOR_FRAME.lintel, LEAF_TOP);
    const [from, to] = [d.foot + leaf + 0.06, d.foot + d.height - DOOR_FRAME.lintel];
    const low = lite && to - from < DOOR_PANES.phone.least;
    const kind = low ? SHOP_PANES.phoneLow : to - from > BARRED ? (lite ? SHOP_PANES.phoneBarred : SHOP_PANES.barred) : lite ? SHOP_PANES.phone : SHOP_PANES.pane;
    const pane = (half: number, y0: number, y1: number): void => {
      const [a, b, out] = [d.u - half, d.u + half, lite ? DOOR_PANES.phone.out : SHOP_DOOR.out];
      const color = doorPaneColor(zero, lite ? inner : -out, Math.floor(d.u / (bay * shopWide(seed))) + d.foot);
      const uv = ([[a, y0], [b, y0], [b, y1], [a, y1]] as const).map(([u, y]) => [u - d.u + kind * DOOR_PANES.shop.off, y] as const);
      fr.face([[a, y0, out], [b, y0, out], [b, y1, out], [a, y1, out]], [0, 0, 1], [...color], { uv: uv as never, meta: fr.wallMeta });
      fr.keep("door-glass", a, b, y0, y1, 0, out);
    };
    // A phone's procedural leaf is one dark plate: the pane covers it from its sill.
    if (lite) {
      pane(inner, d.foot + FIELDS.plinth[0], to);
      continue;
    }
    pane(inner * LIGHTS.half, d.foot + leaf * LIGHTS.from, d.foot + leaf * LIGHTS.to);
    fields(fr, d, inner, leaf * LIGHTS.from);
    if (to - from > 0.04) pane(inner, from, to);
  }
};

/** The same panes on a house of the table whose front of 2077 is not drawn (`?look=full` alone): its doors are the same. */
export const plainDoorGlass = (sink: MeshSink, f: FacadeFrame, lite: boolean): void => {
  const d = designOf(f);
  if (!d || !f.style.shopfront || d.doors.length === 0) return;
  const held = Taken.of(f, d, { threads: [], bridges: [] });
  f.walls.filter((w) => isFront(f, w)).forEach((w, front) => doorGlass(new Front(sink, f, w, held(w, front)), d.doors.filter((x) => x.front === front), lite));
};
