import type { ViewDescriptor } from "@seki/core";
import { Color3, DynamicTexture, type Scene, StandardMaterial, TransformNode, type Vector3 } from "../babylon";
import { marksScene } from "../npr/city-look";
import { LightMark } from "../npr/light-mark";
import type { ToonMaterials } from "../npr/toon-material";
import { sinkToMesh } from "./dressing";
import { planKoiSign } from "./koi-sign-plan";
import type { PropView } from "./props";

type Neon = Extract<ViewDescriptor, { kind: "neon" }>;

/** How far off the wall the game's data hang the plate (m, `interiors.ts`); the sign is built from the wall out. */
const PLATE_OUT = 0.06;

/** Neon Koi's sign over the street, not the neons in the bar. */
export const isKoiSign = (v: Neon): boolean => v.label === "NEON KOI" && v.facing === "z+";

/** How far under the plate its light hangs (m): the plate went up over the windows from 3.50 to 5.52 m, and from there its light no longer reached the paving before the bar with its bright pool. */
export const KOI_LIGHT_DOWN = 2.02;

/** Of what a plate of its size throws on the street and the wall, and of the more of it right by the plate: less, or the letters drown in their own pink. */
const THROWN = { board: 0.55, close: 0.15 } as const;
/** How strong the halo round its tubes is (a plate's: 1): from 40 m the whole one lay over the wall between the letters. */
const HALO = 0.16;

/** The tubes' colours across them, from the edge to the core: the carp's coral and its pink, which stays pink at the core: the picture's own glow lightens it, and a paler one was white. */
const TUBES = { coral: ["#ff3b14", "#ff6a3a", "#ffe0c8"], pink: ["#ff66ac", "#ff98cc", "#ffc4e4"] } as const;

/** A colour without the halo's share: the material's own `HALO` goes over the texture on the picture, and through it into the glow layer. */
const paint = (hex: string): string => `#${[1, 3, 5].map((i) => Math.max(0, parseInt(hex.slice(i, i + 2), 16) - Math.round(255 * HALO)).toString(16).padStart(2, "0")).join("")}`;

const tubeTexture = (scene: Scene, name: string): DynamicTexture => {
  const [w, h] = [32, 32];
  const tex = new DynamicTexture(`${name}-tex`, { width: w, height: h }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  // The texture's rows run up from the canvas's foot: the coral (v 0.25) is the lower half.
  for (const [c, y] of [[TUBES.pink, 0], [TUBES.coral, h / 2]] as const) {
    for (let x = 0; x < w; x++) {
      const off = Math.abs((x + 0.5) / w - 0.5) * 2;
      ctx.fillStyle = paint(off > 0.62 ? c[0] : off > 0.3 ? c[1] : c[2]);
      ctx.fillRect(x, y, 1, h / 2);
    }
  }
  tex.update();
  return tex;
};

/** The sign of the "full power" look in the place of the plate the game's data hang there: one mesh of sheet metal, one of tubes. */
export const buildKoiSign = (scene: Scene, materials: ToonMaterials, name: string, v: Neon, at: Vector3): PropView => {
  const root = new TransformNode(name, scene);
  root.position.copyFrom(at);
  // The front looks to +z over the deptak, so the reader's right is -x.
  const plan = planKoiSign(([u, y, w]) => ({ x: -u, y, z: w }));
  const metal = sinkToMesh(scene, `${name}-metal`, plan.metal, true);
  metal.material = materials.get("facade");
  const tubes = sinkToMesh(scene, `${name}-tubes`, plan.tubes);
  const mat = new StandardMaterial(`${name}-mat`, scene);
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  const tex = tubeTexture(scene, name);
  mat.emissiveTexture = tex;
  mat.emissiveColor = new Color3(HALO, HALO, HALO);
  if (marksScene(materials.cityLook)) new LightMark(mat);
  tubes.material = mat;
  for (const m of [metal, tubes]) {
    m.parent = root;
    m.position.z = -PLATE_OUT;
    m.freezeWorldMatrix();
  }
  return {
    root,
    glowing: [tubes],
    blockers: [],
    casters: [],
    light: { position: { x: at.x, y: at.y - KOI_LIGHT_DOWN, z: at.z + 1.2 }, color: v.color, range: 11, intensity: 0.55, thrown: THROWN },
  };
};
