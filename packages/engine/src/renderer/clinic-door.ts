import type { ViewDescriptor } from "@seki/core";
import { type Scene, TransformNode, type Vector3 } from "../babylon";
import type { ToonMaterials } from "../npr/toon-material";
import { sinkToMesh } from "./dressing";
import { DRESS_FLAG, MeshSink, type Rgba, hexColor } from "./mesh-sink";
import type { PropView } from "./props";

/**
 * The clinic's door in its portal of 2077 (ADR-0143 P3a-3), as the vision's kit has it (`kit/detal.js`, `drzwi`): two leaves of
 * dark steel, each with a panel at its foot and a lit pane over it, and a fanlight of three; white crosses on the panes. The game's
 * door is one plate of glass that slides into the wall: only its picture changes, and it moves as it did. Where the fronts are
 * not drawn the plate stays.
 */
type Block = Extract<ViewDescriptor, { kind: "block" }>;

/** The door's plate and about where it stands, shut or slid open (m). */
export const CLINIC_DOOR = { x: 321.4, z: -72.35, wide: 1.6, high: 2.6 } as const;

export const isClinicDoor = (v: Block, at: { readonly x: number; readonly z: number }): boolean =>
  v.material === "glass" && Math.abs(v.size.x - CLINIC_DOOR.wide) < 0.01 && Math.abs(v.size.y - CLINIC_DOOR.high) < 0.01 && Math.abs(at.x - CLINIC_DOOR.x) < 2 && Math.abs(at.z - CLINIC_DOOR.z) < 0.5;

const STEEL = hexColor("#20354a");
const DARK = hexColor("#17273a");
const BRASS = hexColor("#c39a55");
const [PANE, LOW, CROSS] = ["#f04fb6", "#b93592", "#fff4ff"].map((c) => hexColor(c, DRESS_FLAG.lit)) as [Rgba, Rgba, Rgba];

/** The heights of its parts over its foot (m): the panel at the foot, the panes of the leaves, the fanlight. */
const AT = { panel: [0.14, 0.68], pane: [0.8, 1.8], fan: [1.98, 2.5] } as const;
/** The outer stiles', the middle ones' and a glazing bar's width; how far out of the plate a stile, a bar and a pane are (m). */
const BAR = { side: 0.1, mid: 0.075, thin: 0.03, out: 0.035, near: 0.02, pane: 0.004 } as const;

/** Its plan round its own middle; the street is at -z. */
export const planClinicDoor = (size: { readonly x: number; readonly y: number; readonly z: number }): MeshSink => {
  const s = new MeshSink();
  const [w, h, t] = [size.x / 2, size.y, size.z / 2];
  s.box({ x: 0, y: 0, z: 0 }, size.x, h, size.z, DARK);
  for (const way of [-1, 1] as const) {
    const flat = (x0: number, x1: number, y0: number, y1: number, out: number, color: Rgba): void => {
      const z = way * (t + out);
      const [a, b] = way < 0 ? [x0, x1] : [x1, x0];
      s.quad([{ x: a, y: y0 - h / 2, z }, { x: b, y: y0 - h / 2, z }, { x: b, y: y1 - h / 2, z }, { x: a, y: y1 - h / 2, z }], { x: 0, y: 0, z: way }, color);
    };
    const bar = (x0: number, x1: number, y0: number, y1: number, out: number, color: Rgba = STEEL): void =>
      s.box({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 - h / 2, z: way * (t + out / 2) }, x1 - x0, y1 - y0, out, color);
    const cross = (x: number, y: number, r: number): void => {
      flat(x - r, x + r, y - r * 0.34, y + r * 0.34, BAR.pane + 0.004, CROSS);
      flat(x - r * 0.34, x + r * 0.34, y - r, y + r, BAR.pane + 0.005, CROSS);
    };
    const { side, mid, thin, out, near, pane } = BAR;
    // The stiles and rails.
    for (const [a, b] of [[-w, -w + side], [w - side, w]] as const) bar(a, b, 0, h, out);
    for (const e of [-1, 1]) bar(e < 0 ? -mid : 0.006, e < 0 ? -0.006 : mid, 0, AT.fan[0] - 0.12, out);
    for (const [a, b, o] of [[0, AT.panel[0], out], [AT.panel[1], AT.pane[0], out], [AT.pane[1], AT.fan[0], out + 0.02], [AT.fan[1], h, out]] as const) bar(-w + side, w - side, a, b, o - 0.002);
    // The leaves: a panel with a raised field, a pane with a bar under its upper light, a cross in that, a handle.
    for (const e of [-1, 1]) {
      const [a, b] = e < 0 ? [-w + side, -mid] : [mid, w - side];
      bar(a + 0.07, b - 0.07, AT.panel[0] + 0.07, AT.panel[1] - 0.07, near);
      const step = AT.pane[0] + 0.42;
      flat(a, b, step, AT.pane[1], pane, PANE);
      flat(a, b, AT.pane[0], step, pane, LOW);
      bar(a, b, 1.42, 1.42 + thin, near);
      cross((a + b) / 2, 1.62, 0.115);
      bar(e < 0 ? -0.055 : 0.03, e < 0 ? -0.03 : 0.055, 0.86, 1.3, out + 0.045, BRASS);
    }
    // The fanlight's three panes, the middle one with the cross.
    flat(-w + side, w - side, AT.fan[0], AT.fan[1], pane, PANE);
    for (const x of [-0.25, 0.25]) bar(x - thin / 2, x + thin / 2, AT.fan[0], AT.fan[1], near);
    cross(0, (AT.fan[0] + AT.fan[1]) / 2, 0.15);
  }
  return s;
};

export const buildClinicDoor = (scene: Scene, materials: ToonMaterials, name: string, v: Block, at: Vector3): PropView => {
  const root = new TransformNode(name, scene);
  root.position.copyFrom(at);
  const m = sinkToMesh(scene, `${name}-mesh`, planClinicDoor(v.size), true);
  m.parent = root;
  m.material = materials.get("facade");
  m.isPickable = true;
  m.freezeWorldMatrix();
  return { root, glowing: [], blockers: [m], casters: [m], light: null };
};
