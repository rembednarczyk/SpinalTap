import { type DoorLayout, type DoorModel, doorLayout } from "@seki/core";
import { MeshSink } from "../mesh-sink";
import { block, glow, paint } from "./prop-kit";

/**
 * The doors on the facades (ADR-0058 stage 9), procedural, in a door's frame: its back on the
 * wall at z = 0, its front +z, its foot on the paving at y = 0, `width` x `height`. What phones
 * draw (`low`) and every quality before the props files load; the models of `door-props.glb`
 * take the leaf's place on the others (`door-models.ts`), in the same frame and surround.
 *
 * Every door has the same surround: two jambs and a lintel `FRAME` deep, so its back covers the
 * plinth the facade draws 6 cm out from the wall up to 0.55 m (`facade-plan.ts`), and a stone
 * sill. Over a leaf lower than the door, a fanlight fills the rest (a tall door that took a
 * window's place, a shop's door under the top of its shop window).
 *
 * The surround is light against the dark leaves and the pastel plaster (G-270): in the frame's
 * dark the leaf and the jambs read as one slab from a few metres. Stone on the tenements' and
 * staircases' doors, light aluminium on the shops' and banks'. It stays within the door's
 * width and height, which the slots and the glitch scan keep off the panes, boards and passages.
 */

/** Depth of the surround out from the wall, the jambs' and lintel's width, where the leaf's face is (m). */
export const DOOR_FRAME = { depth: 0.2, side: 0.13, lintel: 0.14, leafAt: 0.08, leafDepth: 0.08 } as const;
/** The narrowest leaf: a narrow door's jambs get thinner instead (m). */
const MIN_LEAF = 0.64;
/**
 * The surround's colours: stone, aluminium, and the sill's (G-270). Near white, so the leaves' dark
 * and every wall stand off them, the palest plaster a map's colour picks (`#e8e2d6`) too: a door
 * does not know its wall's colour, so the frame clears the lightest one.
 */
export const DOOR_STONE = "#f7f4ee";
export const DOOR_METAL = "#eef3f7";
export const DOOR_SILL = "#c9c2b4";
/** The tallest a leaf is drawn; a taller door gets a transom and a fanlight over it (m). */
export const LEAF_TOP = 2.3;

const SILL = paint(DOOR_SILL);
const HOUSING = paint("#2a2e36");
const STEEL = paint("#4a515c");
const DARK = paint("#1b1d22");
const WOOD = paint("#5b3a2c");
const GLASS = glow("#1d3346");
const FANLIGHT = glow("#3b9ea6");

/** The leaf's height under the fanlight, for a door `height` tall (a roller shutter fills it all). */
export const leafHeight = (d: DoorLayout): number => (d.model === "shutter" ? d.height - DOOR_FRAME.lintel : Math.min(d.height - DOOR_FRAME.lintel, LEAF_TOP));

/** A jamb's width: `DOOR_FRAME.side`, thinner on a door too narrow for it and a `MIN_LEAF` leaf. */
export const jambWidth = (d: DoorLayout): number => Math.max(0.06, Math.min(DOOR_FRAME.side, (d.width - MIN_LEAF) / 2));

/** The leaf's width between the jambs. */
export const leafWidth = (d: DoorLayout): number => d.width - 2 * jambWidth(d);

/** The surround's colour: aluminium round a shop's and a bank's door, stone round the others. */
export const surroundColor = (d: DoorLayout): string => (d.model === "shop" || d.model === "code" ? DOOR_METAL : DOOR_STONE);

/** A block of a door's surround in the door's frame as `block` takes it: its foot's middle at (x, y, z), w x h x d. */
export interface SurroundBlock {
  readonly part: "jamb" | "lintel" | "sill" | "transom" | "fanlight";
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
  readonly h: number;
  readonly d: number;
}

/** The blocks of the surround `doorSurround` draws, in its order (the glitch scan's `prop-in-door-frame`). */
export const doorSurroundBlocks = (d: DoorLayout): SurroundBlock[] => {
  const { depth, lintel } = DOOR_FRAME;
  const side = jambWidth(d);
  const z = depth / 2;
  const out: SurroundBlock[] = [];
  for (const x of [-(d.width - side) / 2, (d.width - side) / 2]) out.push({ part: "jamb", x, y: 0, z, w: side, h: d.height, d: depth });
  out.push({ part: "lintel", x: 0, y: d.height - lintel, z, w: d.width, h: lintel, d: depth });
  // The sill a few centimetres out in front of the jambs: a step the ink outlines.
  out.push({ part: "sill", x: 0, y: 0, z: z + 0.02, w: d.width, h: 0.03, d: depth + 0.04 });
  const leaf = leafHeight(d);
  const gap = d.height - lintel - leaf;
  if (gap > 0.04) {
    out.push({ part: "transom", x: 0, y: leaf, z, w: d.width - 2 * side, h: 0.06, d: depth * 0.8 });
    out.push({ part: "fanlight", x: 0, y: leaf + 0.06, z: DOOR_FRAME.leafAt, w: d.width - 2 * side, h: Math.max(gap - 0.06, 0.01), d: 0.02 });
  }
  return out;
};

/** The surround: jambs, lintel, the sill, and the fanlight with its transom over a lower leaf. */
export const doorSurround = (sink: MeshSink, d: DoorLayout): void => {
  const color = paint(surroundColor(d));
  for (const b of doorSurroundBlocks(d)) block(sink, b.x, b.y, b.z, b.w, b.h, b.d, b.part === "sill" ? SILL : b.part === "fanlight" ? FANLIGHT : color);
};

const leaves: Readonly<Record<DoorModel, (sink: MeshSink, w: number, h: number, z: number) => void>> = {
  steel: (sink, w, h, z) => {
    block(sink, 0, 0, z, w, h, DOOR_FRAME.leafDepth, STEEL);
    block(sink, 0, 1.0, z + 0.05, w * 0.8, 0.05, 0.03, DARK);
  },
  "steel-double": (sink, w, h, z) => {
    for (const s of [-1, 1]) block(sink, (s * w) / 4, 0, z, w / 2 - 0.01, h, DOOR_FRAME.leafDepth, STEEL);
    block(sink, 0, 1.0, z + 0.05, w * 0.8, 0.05, 0.03, DARK);
  },
  shop: (sink, w, h, z) => {
    for (const s of [-1, 1]) block(sink, (s * (w - 0.06)) / 2, 0, z, 0.06, h, DOOR_FRAME.leafDepth, DARK);
    block(sink, 0, 0, z, w, 0.25, DOOR_FRAME.leafDepth, DARK);
    block(sink, 0, 0.25, z, w - 0.12, h - 0.25, 0.02, GLASS);
  },
  tall: (sink, w, h, z) => {
    for (const s of [-1, 1]) block(sink, (s * w) / 4, 0, z, w / 2 - 0.01, h, DOOR_FRAME.leafDepth, WOOD);
    for (const s of [-1, 1]) block(sink, (s * w) / 4, h * 0.55, z + 0.045, w / 2 - 0.2, h * 0.35, 0.02, GLASS);
  },
  code: (sink, w, h, z) => {
    block(sink, 0, 0, z, w, h, DOOR_FRAME.leafDepth, DARK);
    block(sink, w / 2 - 0.16, 1.2, z + 0.05, 0.12, 0.2, 0.03, glow("#00e5ff"));
  },
  // ADR-0096 stage 6: the fire exit's steel double door with its push bar (the model of `extra-props.glb` stands in for it).
  exit: (sink, w, h, z) => {
    for (const s of [-1, 1]) block(sink, (s * w) / 4, 0, z, w / 2 - 0.01, h, DOOR_FRAME.leafDepth, STEEL);
    block(sink, 0, 1.0, z + 0.06, w * 0.85, 0.06, 0.05, STEEL);
  },
  shutter: (sink, w, h, z) => {
    block(sink, 0, 0, z, w, h, 0.04, STEEL);
    for (let y = 0.3; y < h - 0.1; y += 0.3) block(sink, 0, y, z + 0.02, w, 0.03, 0.02, DARK);
    block(sink, 0, h - 0.3, z + 0.045, w, 0.3, 0.09, HOUSING);
  },
};

/** A leaf between the jambs: `width` the door's, drawn at the face the models' leaves stand at. */
export const doorLeaf = (sink: MeshSink, d: DoorLayout): void => leaves[d.model](sink, leafWidth(d), leafHeight(d), DOOR_FRAME.leafAt);

const cache = new Map<number, MeshSink>();

/** The procedural door of a variant, built once per variant. */
export const proceduralDoor = (variant: number): MeshSink => {
  let m = cache.get(variant);
  if (!m) {
    const d = doorLayout(variant);
    m = new MeshSink();
    doorSurround(m, d);
    doorLeaf(m, d);
    cache.set(variant, m);
  }
  return m;
};

/** For the gallery's row: a 1.2 x 2.3 m door of each model. */
export const doorOfShape = (shape: number): MeshSink => proceduralDoor(shape + 8 * (8 + 64 * 15));
