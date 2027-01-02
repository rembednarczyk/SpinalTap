import { type BaseTexture, BindBonesParameters, Color3, type Scene, ShaderMaterial, type Texture } from "../babylon";
import type { ToonPreset } from "./presets";
import { ditherOf } from "./body-dither";
import { dentedFragment } from "./cloth-dent";
import { CUT_EDGE } from "./cut-outs";
import type { DetailBinding } from "./detail-textures";
import { DUSK } from "./dusk-look";
import { FIGURE_NEON, FIGURE_NEON_CROWD, FIGURE_NEON_SIDE_UNIFORMS, FIGURE_NEON_UNIFORMS } from "./figure-neon";
import { KOI_GLOW } from "./koi-glow";
import { POND_CLOCK } from "./koi-pond";
import { MIST_TILES_SAMPLER, MIST_TILES_UNIFORMS } from "./mist-tiles";
import { NEON_AIR, NEON_AIR_SAMPLER, NEON_STREET_SAMPLER } from "./neon-air";
import { NEON, NEON_SAMPLER } from "./neon-look";
import { type CityLook, TODAY_LOOK, marksScene } from "./city-look";
import { SOLID_MODE } from "./light-mark";
import { UNPAINTED } from "./paint-look";
import { PAINTED } from "./wall-paint";
import { PAINTED_INK } from "./painted-ink";
import { PANES } from "./toon-panes";
import { ROOMS } from "./toon-rooms";
import { SHEET, SHEET_MAP, SHEET_SAMPLER, SHEET_UNIFORMS, SHEET_VERTEX_TONE, type SheetTone, sheetPaint, vertexToned } from "./sheet-tones";
import { TOON_FRAGMENT, TOON_VERTEX } from "./toon-shader";
import { GRAFFITI, GRAFFITI_SAMPLER } from "./wall-graffiti";
import { WORN, WORN_LITE } from "./wall-wear";
import { WET_MIRROR, WET_MIRROR_LITE } from "./wet-mirror";
import { WET_PANE_UNIFORMS } from "./wet-panes";

const UNIFORMS = [
  "world",
  "viewProjection",
  "shadowMatrix",
  "shadowParams",
  "shadeColor",
  "fill",
  "fillColor",
  "flashLight",
  "cameraPosition",
  "baseColor",
  "emissiveColor",
  "sunDir",
  "sunColor",
  "ambientColor",
  "rimColor",
  "rimStrength",
  "rimTint",
  "gloss",
  "windows",
  "fogColor",
  "fogDensity",
  "pointPos",
  "pointColor",
  "pointClip",
  "pointClipY",
  "pointCount",
  "selfLit",
  "envStrength",
  "dither",
  "wetTint",
  "wetness",
  "wind",
  "streakLamp",
  "streakColor",
  "streakCount",
  "lining",
  "leggings",
  "leggingsTop",
  "leggingsBare",
  "duskNow",
  "neonAt",
  "neonAir",
  "neonSteam",
  ...MIST_TILES_UNIFORMS,
  ...KOI_GLOW.uniforms,
  ...WET_PANE_UNIFORMS,
];

const SAMPLERS = ["shadowSampler", "shadowMovingSampler", "baseSampler"];

export const hex = (h: string): Color3 => Color3.FromHexString(h);

/** The wet-asphalt probe (ADR-0036) a material compiles in: texture and brightness. */
export interface ToonEnvBinding {
  readonly texture: BaseTexture;
  readonly strength: number;
}

/** Cloth painted on the skin below a height of the rest pose, in the mesh's units (a child's legs). */
export interface Leggings {
  readonly color: string;
  readonly top: number;
  /** Only over bare skin (redder than blue): the stockings painted on it stay. */
  readonly bareOnly: boolean;
}

/** How a toon material is compiled: everything that picks defines, samplers and attributes. */
export interface ToonMaterialSpec {
  readonly texture?: Texture | null;
  readonly alpha?: "ALPHATEST" | "ALPHABLEND" | null;
  readonly tint?: boolean;
  /** Colour of the cloth behind the texture's cut-out part (null: none). */
  readonly lining?: string | null;
  readonly leggings?: Leggings | null;
  readonly extra?: readonly string[];
  /** The probe, when this preset samples it. */
  readonly env?: ToonEnvBinding | null;
  /** The detail textures (ADR-0092), for the city's facades and ground. */
  readonly detail?: DetailBinding | null;
  /** The parts of the trial look compiled in (ADR-0143). */
  readonly look?: CityLook;
  /** The sheet shading (ADR-0142) of a character's surface: what it paints and the shade its file brings; null: today's shading. */
  readonly sheet?: { readonly tone: SheetTone; readonly shade: BaseTexture | null; readonly film?: boolean } | null;
  /** No pass draws the wet street's reflections (a phone): the ground does. */
  readonly mirrorsItself?: boolean;
}

/** Whether the neons' mist lies before a surface: not the characters, what they hold, nor what glows. */
const misty = (p: ToonPreset, look: CityLook): boolean => look.neons && !p.fill && !p.held && !p.emissive;

/** Whether the neons light a surface as a person's (`figure-neon.ts`): not the eyes and the lips, which have no rim. */
const figured = (p: ToonPreset, look: CityLook): boolean => look.figures && !!p.fill && !!p.rimStrength;

/**
 * Compiles one toon shader material from a preset: the defines of its surface, texture and
 * probe, and the preset's own colours. The shared light rig, lights and shadow come later.
 */
export const createToonMaterial = (scene: Scene, name: string, p: ToonPreset, spec: ToonMaterialSpec = {}): ShaderMaterial => {
  const { texture = null, alpha = null, tint = false, lining = null, leggings = null, extra = [], env = null, detail = null, look = TODAY_LOOK, sheet = null, mirrorsItself = false } = spec;
  const shade = texture ? (sheet?.shade ?? null) : null;
  const lite = look.wet && mirrorsItself && p.water === true;
  const m = new ShaderMaterial(
    `toon-${name}`,
    scene,
    { vertexSource: TOON_VERTEX, fragmentSource: dentedFragment(TOON_FRAGMENT) },
    {
      attributes: texture ? ["position", "normal", "uv"] : p.city ? ["position", "normal", "uv", "uv2", ...(p.water ? ["uv3"] : [])] : ["position", "normal", ...(p.graffiti ? ["uv"] : [])],
      uniforms: [...UNIFORMS, ...(look.rooms && p.city === "facade" ? [POND_CLOCK] : []), ...(figured(p, look) ? [...FIGURE_NEON_UNIFORMS, ...(sheet ? FIGURE_NEON_SIDE_UNIFORMS : [])] : []), ...(sheet ? SHEET_UNIFORMS : [])],
      samplers: [...SAMPLERS, ...(p.graffiti ? [GRAFFITI_SAMPLER] : []), ...(env ? ["envSampler"] : []), ...(detail ? detail.map(([name]) => name) : []), ...(look.neons && p.city ? [p.city === "facade" ? NEON_SAMPLER : NEON_STREET_SAMPLER] : []), ...(misty(p, look) ? [NEON_AIR_SAMPLER, MIST_TILES_SAMPLER] : []), ...(shade ? [SHEET_SAMPLER] : [])],
      defines: [
        ...(texture ? ["UV1", "TEXTURE", ...(alpha ? [alpha] : []), ...(tint ? ["TINT"] : []), ...(lining ? ["LINING"] : []), ...(leggings ? ["LEGGINGS"] : [])] : []),
        ...(p.surface === "concrete" ? ["CONCRETE_PANELS"] : p.surface === "metal" ? ["METAL_PANELS"] : []),
        ...(p.vertexFlags ? ["DRESS_FLAGS"] : []),
        ...(p.city === "facade" ? ["UV1", "UV2", "FACADE"] : p.city === "ground" ? ["UV1", "UV2", "MAP_GROUND"] : []),
        ...(p.graffiti && !texture ? ["UV1", GRAFFITI] : []),
        ...(p.water ? ["WATER_MASK"] : []),
        ...extra,
        ...(env ? ["ENV_REFLECT"] : []),
        ...(detail ? ["DETAIL"] : []),
        ...(marksScene(look) ? [PAINTED_INK, ...(p.held ? [UNPAINTED] : [])] : []),
        ...(look.paint && p.city ? [PAINTED] : []),
        ...(look.dusk ? [DUSK] : []),
        ...(look.neons && p.city ? [NEON] : []),
        ...(look.neons && look.rooms && p.city ? [KOI_GLOW.define] : []),
        ...(misty(p, look) ? [NEON_AIR] : []),
        ...(figured(p, look) ? [FIGURE_NEON, ...(p.vertexFlags ? [FIGURE_NEON_CROWD] : [])] : []),
        ...(look.wet ? [WET_MIRROR, ...(lite ? [WET_MIRROR_LITE] : [])] : []),
        ...(look.rooms && p.city === "facade" ? [ROOMS] : []),
        ...(sheet ? [SHEET, ...(shade ? [SHEET_MAP] : []), ...(vertexToned(name) ? [SHEET_VERTEX_TONE] : [])] : []),
        ...(look.facades && p.city === "facade" ? [PANES, WORN, ...(mirrorsItself ? [WORN_LITE] : [])] : []),
      ],
      needAlphaBlending: alpha === "ALPHABLEND",
      // Babylon's own passes over the figure cut the same holes (G-493): the ink hull, and the depth
      // and normals the line art is drawn from. They ask the material for the texture to test.
      needAlphaTesting: alpha === "ALPHATEST",
    },
  );
  // The geometry buffer reads the edge from here too; without it Babylon cuts at 0.4.
  if (alpha === "ALPHATEST") Object.assign(m, { getAlphaTestTexture: () => texture, alphaCutOff: CUT_EDGE });
  // Per mesh, after the shared uniforms: only the player's figure is ever faded. The bones too:
  // ShaderMaterial binds them only when the material or effect changes (`mustRebind`), so the cut
  // garments and cloth of several characters, drawn one after another in the alpha-test list with
  // one material, took the first one's skeleton: a jacket on kaito.vrm's 117 bones read the
  // ganger's 67 and threw spikes across to the others, and a ganger's jacket and the skin left
  // under it took another's pose, a second figure beside its own (user notes of 25.11, G-974).
  m.onBindObservable.add((mesh) => {
    const effect = m.getEffect();
    if (!effect) return;
    effect.setFloat("dither", ditherOf(mesh));
    if (mesh.skeleton && mesh.useBones && mesh.computeBonesUsingShaders) BindBonesParameters(mesh, effect);
  });
  if (p.held && marksScene(look)) m.alphaMode = SOLID_MODE;
  if (texture) m.setTexture("baseSampler", texture);
  if (sheet) {
    const film = texture !== null && sheet.film === true, tone = sheetPaint(sheet.tone, film);
    m.setColor3("sheetLight", Color3.FromArray(tone.light));
    m.setColor3("sheetShade", Color3.FromArray(tone.shade));
    m.setColor3("sheetDeep", Color3.FromArray(tone.deep));
    m.setFloat("sheetEdge", tone.edge);
    m.setVector2("sheetKind", { x: tone.kind[0], y: tone.kind[1] });
    m.setFloat("sheetFilm", film ? 1 : 0);
    m.setFloat("sheetGamma", texture && !texture.gammaSpace ? 1 : 0);
    if (shade) m.setTexture(SHEET_SAMPLER, shade);
  }
  if (lining) m.setColor3("lining", hex(lining));
  if (leggings) {
    m.setColor3("leggings", hex(leggings.color));
    m.setFloat("leggingsTop", leggings.top);
    m.setFloat("leggingsBare", leggings.bareOnly ? 1 : 0);
  }
  m.setColor3("baseColor", hex(p.base));
  m.setColor3("emissiveColor", hex(p.emissive ?? "#000000"));
  m.setColor3("rimColor", hex(p.rim ?? "#ffffff"));
  m.setFloat("rimStrength", p.rimStrength ?? 0.2);
  m.setFloat("gloss", p.gloss ?? 0);
  m.setFloat("windows", p.windows ? 1 : 0);
  m.setFloat("fill", p.fill ?? 0);
  m.setFloat("selfLit", 1);
  for (const [name, tex] of detail ?? []) m.setTexture(name, tex);
  if (env) {
    m.setTexture("envSampler", env.texture);
    m.setFloat("envStrength", env.strength);
  }
  return m;
};
