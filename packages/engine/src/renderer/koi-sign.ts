import type { ViewDescriptor } from "@seki/core";
import { Color3, DynamicTexture, type Scene, StandardMaterial, TransformNode, type Vector3 } from "../babylon";
import { marksScene } from "../npr/city-look";
import { LightMark } from "../npr/light-mark";
import type { ToonMaterials } from "../npr/toon-material";
import { sinkToMesh } from "./dressing";
import { type KoiSignLook, planKoiSign } from "./koi-sign-plan";
import type { PropView } from "./props";

type Neon = Extract<ViewDescriptor, { kind: "neon" }>;

/** Which of the two versions the game hangs until the user has chosen one. */
const KOI_SIGN: KoiSignLook = "scales";

/** How far off the wall the game's data hang the plate (m, `interiors.ts`); the sign is built from the wall out. */
const PLATE_OUT = 0.06;

/** Neon Koi's sign over the street, not the neons in the bar. */
export const isKoiSign = (v: Neon): boolean => v.label === "NEON KOI" && v.facing === "z+";

/** The tubes' colours across them, from the edge to the core: the carp's coral and its pink. */
const TUBES = { coral: ["#ff3b14", "#ff6a3a", "#ffe0c8"], pink: ["#ff2f86", "#ff6fae", "#ffe2f0"] } as const;

const tubeTexture = (scene: Scene, name: string): DynamicTexture => {
  const [w, h] = [32, 32];
  const tex = new DynamicTexture(`${name}-tex`, { width: w, height: h }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  // The texture's rows run up from the canvas's foot: the coral (v 0.25) is the lower half.
  for (const [c, y] of [[TUBES.pink, 0], [TUBES.coral, h / 2]] as const) {
    for (let x = 0; x < w; x++) {
      const off = Math.abs((x + 0.5) / w - 0.5) * 2;
      ctx.fillStyle = off > 0.62 ? c[0] : off > 0.3 ? c[1] : c[2];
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
  const plan = planKoiSign(KOI_SIGN, ([u, y, w]) => ({ x: -u, y, z: w }));
  const metal = sinkToMesh(scene, `${name}-metal`, plan.metal, true);
  metal.material = materials.get("facade");
  const tubes = sinkToMesh(scene, `${name}-tubes`, plan.tubes);
  const mat = new StandardMaterial(`${name}-mat`, scene);
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  const tex = tubeTexture(scene, name);
  mat.emissiveTexture = tex;
  mat.diffuseTexture = tex;
  mat.emissiveColor = Color3.White();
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
    light: { position: { x: at.x, y: at.y, z: at.z + 1.2 }, color: v.color, range: 11, intensity: 0.55 },
  };
};
