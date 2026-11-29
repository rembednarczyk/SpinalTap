import { FARA_HOLO, FARA_HOLO_FOOT } from "@seki/sim";
import { letters } from "../metro/pavilion-signs";
import type { MeshSink, Rgba, Vec } from "../mesh-sink";
import type { Box2 } from "./polygon";
import { MAP_SIGN_KIND, signTint } from "./sign-plan";
import { type Uv, quadUv } from "./sink-ops";

/*
 * Kagami's ad over the fara's foundations once the church's scan is sold (ADR-0108, "Wierni hologramu"): Kagami's own
 * projector, set where the community's stood in the nave's middle aisle (`FARA_HOLO`), throws a corporation's sign where
 * the church stood. In the map city's signs' mesh of the cell holding it, as the building sites' boards
 * (`site-signs.ts`): one pane of the sign shader's hologram (`holoPanel`) along the nave's axis, both ways, the projector's beam fanning up to its foot, and
 * the brand in the glyph atlas's letters on each face, so it reads from Grodzka and from the square's south side alike.
 * No draw call and no mesh more. The brand is a name, not a sentence: no catalog key (ADR-0056).
 * Pattern: the advertising takeover of a public screen (the city's billboards); the pane, the site boards' hologram.
 */

/** The brand as the atlas draws it. */
const BRAND = "KAGAMI";
/** The pane (m): its width along the nave's axis, its foot and top over the foundations' top. */
const AD = { width: 12, bottom: 3.0, top: 7.8 } as const;
/** The letters' height and middle (m over the foundations' top), and how far in from the pane's sides they keep. */
const LETTERS = { h: 2.6, y: 5.4, margin: 0.5 } as const;
/** The projector's lens (m over the foundations' top) and the beam's half width there. */
const LENS = { y: 0.9, half: 0.3 } as const;
/** Kagami's magenta for the pane and the beam, its mirror white for the letters; under the boards' brightness (1). */
const PANE_TINT = "#ff4fc3";
const LETTER_TINT = "#f2f6ff";
const BRIGHTNESS = 0.8;
/** One seed for the pane and the beam: they flicker together, as one projection. */
const SEED = 0.57;

const UV: readonly [Uv, Uv, Uv, Uv] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
/** The beam's uv: bright (y 1) at the lens, faint at the pane. */
const BEAM_UV: readonly [Uv, Uv, Uv, Uv] = [
  [0, 1],
  [1, 1],
  [1, 0],
  [0, 0],
];
const FLIP: readonly [Uv, Uv, Uv, Uv] = [UV[1], UV[0], UV[3], UV[2]];
const BEAM_FLIP: readonly [Uv, Uv, Uv, Uv] = [BEAM_UV[1], BEAM_UV[0], BEAM_UV[3], BEAM_UV[2]];

/** A quad both ways (the signs cull their backs). */
const both = (sink: MeshSink, q: [Vec, Vec, Vec, Vec], n: Vec, color: Rgba, uv: readonly [Uv, Uv, Uv, Uv], flip: readonly [Uv, Uv, Uv, Uv], kind: number): void => {
  quadUv(sink, q, n, color, uv, [SEED, kind]);
  quadUv(sink, [q[1], q[0], q[3], q[2]], { x: -n.x, y: -n.y, z: -n.z }, color, flip, [SEED, kind]);
};

/** Kagami's ad, when the cell (half-open bounds) holds the fara's projector; how many pieces it drew. */
export const planKagamiAd = (sink: MeshSink, bounds: Box2): number => {
  const { x, z } = FARA_HOLO;
  if (x < bounds.minX || x >= bounds.maxX || z < bounds.minZ || z >= bounds.maxZ) return 0;
  const foot = FARA_HOLO_FOOT;
  const hw = AD.width / 2;
  // Along the nave's axis (east to west along x): the pane faces north and south.
  const n: Vec = { x: 0, y: 0, z: 1 };
  const p = (dx: number, y: number): Vec => ({ x: x + dx, y: foot + y, z });
  const pane = signTint(PANE_TINT, BRIGHTNESS);
  both(sink, [p(-hw, AD.bottom), p(hw, AD.bottom), p(hw, AD.top), p(-hw, AD.top)], n, pane, UV, FLIP, MAP_SIGN_KIND.holoPanel);
  both(sink, [p(-LENS.half, LENS.y), p(LENS.half, LENS.y), p(hw, AD.bottom), p(-hw, AD.bottom)], n, signTint(PANE_TINT, 0.5), BEAM_UV, BEAM_FLIP, MAP_SIGN_KIND.beam);
  const room = AD.width - 2 * LETTERS.margin;
  letters(sink, BRAND, p(0, LETTERS.y), n, LETTERS.h, room, LETTER_TINT);
  letters(sink, BRAND, p(0, LETTERS.y), { x: 0, y: 0, z: -1 }, LETTERS.h, room, LETTER_TINT);
  return 2 + 2 * BRAND.length;
};
