import { type AbstractMesh, Constants, type GlowLayer, type Material, type Scene, ShaderMaterial, Vector2, Vector3 } from "../babylon";
import type { LightingRig } from "../npr/lighting";
import { hex } from "../npr/toon-material-factory";

/**
 * The close-ups' glass (ADR-0131 stage 3b): one material for the scene, drawn after the opaque pass over the panes'
 * sub-mesh of each close-up pool (`vehicle-closeups.ts`). The metro pavilions' glass (`mapcity/map-signs.ts`) with a
 * tint: premultiplied alpha, so it darkens what is behind it as well as mirroring the sky (Fresnel after Schlick,
 * 1994), no depth written (the inside's ink shows through it at full strength, the user's decision 3), out of the
 * G-buffer, the glow layer and the shadows. Each pane's vertex brings its tint `t` (`GLASS_TINT_KIND`: 0.25 ahead of
 * the B-pillar, 0.65 behind it, 0.85 on a driving car other than hers) in an attribute of its own, not the colours'
 * alpha: the Kozioł GT's and the hovercar's panes share vertices with their body (the verifier of stage 3a). From 60%
 * of the close-ups' reach to all of it a pane turns opaque and as dark as the near version's, so a close-up giving
 * its place back to the near version does not pop.
 */

/** The vertex attribute of the panes' tint (one float a vertex, 0 off the glass). */
export const GLASS_TINT_KIND = "glassTint";
/** The tint of every pane of a driving car other than hers, until drivers sit in them (ADR-0131 §4, stage 5). */
export const DRIVING_TINT = 0.85;
/** Where the panes start to turn opaque: this share of the close-ups' reach (`VEHICLE_LOD.highReach`). */
export const GLASS_FADE_FROM = 0.6;
/** How much of what is left after the tint the glass mirrors at a grazing look (Schlick's (1 − cos)², weighted). */
const MIRROR = 0.8;
/** The near versions' pane (`glass-dark` of the kit's palette, `tools/city_kit_palette.py`): what a far pane fades to. */
const PANE = "#121a24";

/** The distances (m, from the camera on the ground) over which the panes turn opaque for a reach of the close-ups. */
export const glassFade = (reach: number): readonly [number, number] => [GLASS_FADE_FROM * reach, reach];

/** How far a pane `d` m off the camera has turned opaque for a reach of the close-ups: 0 near, 1 at the reach and past it. */
export const fadeAt = (d: number, reach: number): number => {
  const [from, to] = glassFade(reach);
  return Math.min(Math.max((d - from) / Math.max(to - from, 1e-6), 0), 1);
};

/** A pane's alpha of tint `t` seen at `cos` (of the angle between its normal and the eye), `fade` of the way opaque. */
export const glassAlpha = (t: number, cos: number, fade = 0): number => {
  const a = t + (1 - t) * MIRROR * (1 - cos) ** 2;
  return a + (1 - a) * fade;
};

const VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute float ${GLASS_TINT_KIND};
uniform mat4 world;
uniform mat4 viewProjection;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vTint;
void main(void) {
  vec4 w = world * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = mat3(world) * normal;
  vTint = ${GLASS_TINT_KIND};
  gl_Position = viewProjection * w;
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vTint;
uniform vec3 cameraPosition;
uniform vec3 sunDir;
uniform vec3 sunColor;
uniform vec3 ambientColor;
uniform vec3 fogColor;
uniform float fogDensity;
uniform vec3 paneColor;
uniform vec2 fade;
void main(void) {
  vec3 n = normalize(vNormal);
  vec3 toEye = cameraPosition - vWorld;
  float dist = length(toEye);
  vec3 v = toEye / max(dist, 0.0001);
  float c = clamp(dot(n, v), 0.0, 1.0);
  float f = (1.0 - c) * (1.0 - c);
  float t = vTint;
  float mirror = (1.0 - t) * ${MIRROR.toFixed(2)} * f;
  float a = t + mirror;
  // The tint lit as the near version's pane (ambient and the banded sun of the toon shading), the sky mirrored over it:
  // the haze at the horizon, the ambient light up high, one soft streak slanting over it.
  vec3 sl = normalize(sunDir);
  vec3 pane = paneColor * (ambientColor + sunColor * smoothstep(0.1, 0.3, dot(n, sl)));
  vec3 r = reflect(-v, n);
  vec3 sky = mix(fogColor, ambientColor * 1.6, clamp(r.y * 1.5, 0.0, 1.0));
  float streak = smoothstep(0.18, 0.0, abs(fract(r.x * 0.9 + r.y * 1.3 + r.z * 0.4) - 0.5) - 0.12);
  sky += sunColor * (0.12 * streak + 0.5 * pow(max(dot(r, sl), 0.0), 48.0));
  vec3 col = mix(pane, sky, mirror / max(a, 0.001));
  // Past 60% of the close-ups' reach: opaque and the near version's pane by its end.
  float k = clamp((length(toEye.xz) - fade.x) / max(fade.y - fade.x, 0.000001), 0.0, 1.0);
  a = mix(a, 1.0, k);
  col = mix(col, pane, k);
  float fog = clamp(1.0 - exp(-pow(dist * fogDensity, 2.0)), 0.0, 1.0);
  col = mix(col, fogColor, fog);
  gl_FragColor = vec4(col * a, a);
}
`;

/** Babylon's glow layer draws through a thin layer of its own, which asks this of each sub-mesh before drawing it. */
type ThinGlow = { _canRenderMesh(mesh: AbstractMesh, material: Material): boolean };
/** The materials each glow layer leaves out. */
const outOfGlow = new WeakMap<GlowLayer, WeakSet<Material>>();

/**
 * Keeps the sub-meshes on `material` out of `glow` (§3 of ADR-0131: the glass has nothing to glow). The glow layer draws
 * every sub-mesh of a mesh it includes, so a pool's panes went to it too, in its neutral colour: one draw more a pool
 * with panes in view (`npr-perf` of 20.12: up to 8 calls more where ADR-0131 counted 2). Babylon has no list of
 * sub-meshes to leave out: its thin layer's `_canRenderMesh` (true for any material) answers no for these.
 */
export const keepOutOfGlow = (glow: GlowLayer, material: Material): void => {
  let left = outOfGlow.get(glow);
  if (!left) {
    const out = new WeakSet<Material>();
    const thin = (glow as unknown as { _thinEffectLayer: ThinGlow })._thinEffectLayer;
    const can = thin._canRenderMesh.bind(thin);
    thin._canRenderMesh = (mesh, m) => !out.has(m) && can(mesh, m);
    outOfGlow.set(glow, out);
    left = out;
  }
  left.add(material);
};

/** The glass of the close-ups of a scene: its material, its light the rig of the time of day. */
export class VehicleGlass {
  readonly material: ShaderMaterial;
  private rig: LightingRig | null = null;

  constructor(scene: Scene, reach: number) {
    const m = new ShaderMaterial("vehicle-glass", scene, { vertexSource: VERTEX, fragmentSource: FRAGMENT }, {
      attributes: ["position", "normal", GLASS_TINT_KIND],
      uniforms: ["world", "viewProjection", "cameraPosition", "sunDir", "sunColor", "ambientColor", "fogColor", "fogDensity", "paneColor", "fade"],
      needAlphaBlending: true,
    });
    m.alphaMode = Constants.ALPHA_PREMULTIPLIED;
    m.disableDepthWrite = true;
    m.backFaceCulling = true;
    const [from, to] = glassFade(reach);
    m.setVector2("fade", new Vector2(from, to));
    m.setColor3("paneColor", hex(PANE));
    this.material = m;
  }

  /** The time of day's light and haze (`ToonMaterials.currentRig`), pushed when it is another rig. */
  setRig(rig: LightingRig): void {
    if (rig === this.rig) return;
    this.rig = rig;
    const m = this.material;
    m.setVector3("sunDir", new Vector3(rig.sunDir.x, rig.sunDir.y, rig.sunDir.z));
    m.setColor3("sunColor", hex(rig.sunColor));
    m.setColor3("ambientColor", hex(rig.ambient));
    m.setColor3("fogColor", hex(rig.fogColor));
    m.setFloat("fogDensity", rig.fogDensity);
  }

  dispose(): void {
    this.material.dispose(false, false);
  }
}
