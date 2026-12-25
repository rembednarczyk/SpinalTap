import { Constants, type Mesh, MeshClass, type Scene, ShaderMaterial, VertexBuffer, VertexData } from "../babylon";
import { type LitIndicators, type SignalCar, TurnSignals, spotInWorld } from "./turn-signal-lamps";

/**
 * The street cars' indicators drawn (ADR-0134 stage 3): each lit lamp an amber glow turned to the eye, as the
 * headlights' glares (`vehicle-headlights.ts`), on every level of detail (the far one flashes its glow alone, as the
 * ADR allows), all in one mesh in world space: one draw call, no depth written, out of the G-buffer (no ink).
 */

const VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec4 color;
attribute vec2 uv;
uniform mat4 view;
uniform mat4 viewProjection;
uniform vec3 cameraPosition;
uniform float size;
varying vec3 vColor;
varying vec2 vUV;
varying float vDist;
void main(void) {
  vUV = uv;
  vColor = color.rgb;
  vec3 right = vec3(view[0][0], view[1][0], view[2][0]);
  vec3 up = vec3(view[0][1], view[1][1], view[2][1]);
  // Pulled a little towards the eye off the lamp, so the body's face does not cut its glow.
  vec3 p = position + (right * uv.x + up * uv.y) * size + normalize(cameraPosition - position) * 0.12;
  vDist = length(cameraPosition - p);
  gl_Position = viewProjection * vec4(p, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vColor;
varying vec2 vUV;
varying float vDist;
uniform float fogDensity;
void main(void) {
  float k = max(1.0 - length(vUV * 2.0), 0.0);
  float a = pow(k, 2.2) * 0.7 + pow(k, 8.0) * 1.1;
  a *= exp(-fogDensity * vDist * 0.6);
  gl_FragColor = vec4(vColor * a, 1.0);
}
`;

/** Most cars' indicators drawn at once, the nearest. */
export const INDICATOR_CARS = 32;
/** m across a lamp's glow. */
export const INDICATOR_SIZE = 0.55;
/** The amber of the lamps (ECE R6), its strength in the glow. */
export const INDICATOR_AMBER: readonly [number, number, number] = [1, 0.5, 0.06];
const STRENGTH = 1.6;
const LAMPS = 2;
const CORNERS: readonly (readonly [number, number])[] = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
];

/** The lamps' vertices: a quad a lamp, its corners at its middle (the shader spreads them), folded to a point when unlit. */
export interface IndicatorBuffers {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint32Array;
}

export const indicatorBuffers = (cars: number): IndicatorBuffers => {
  const quads = cars * LAMPS;
  const uvs = new Float32Array(quads * 8);
  const indices = new Uint32Array(quads * 6);
  for (let q = 0; q < quads; q++) {
    CORNERS.forEach(([u, v], k) => uvs.set([u, v], q * 8 + k * 2));
    indices.set([0, 1, 2, 0, 2, 3].map((i) => q * 4 + i), q * 6);
  }
  return { positions: new Float32Array(quads * 12), colors: new Float32Array(quads * 16), uvs, indices };
};

/**
 * Writes the lamps of the `lit` cars nearest `eye` into `out` (at most its cars), folds the rest written last frame
 * (`before` cars) and returns how many cars it wrote.
 */
export const writeIndicators = (lit: readonly LitIndicators[], eye: { readonly x: number; readonly z: number }, out: IndicatorBuffers, before: number): number => {
  const most = out.positions.length / (LAMPS * 12);
  const near = (l: LitIndicators) => Math.hypot(l.transform.position.x - eye.x, l.transform.position.z - eye.z);
  const shown = lit.length > most ? [...lit].sort((a, b) => near(a) - near(b)).slice(0, most) : lit;
  shown.forEach((car, c) =>
    car.spots.forEach((spot, j) => {
      const q = c * LAMPS + j;
      const w = spotInWorld(car.transform, spot);
      for (let k = 0; k < 4; k++) {
        out.positions.set([w.x, w.y, w.z], q * 12 + k * 3);
        out.colors.set([INDICATOR_AMBER[0] * STRENGTH, INDICATOR_AMBER[1] * STRENGTH, INDICATOR_AMBER[2] * STRENGTH, 1], q * 16 + k * 4);
      }
    }),
  );
  // Those drawn last frame and not now: folded to a point, black.
  out.positions.fill(0, shown.length * LAMPS * 12, Math.max(before, shown.length) * LAMPS * 12);
  out.colors.fill(0, shown.length * LAMPS * 16, Math.max(before, shown.length) * LAMPS * 16);
  return shown.length;
};

/** The driving cars' indicators: their flashers (`TurnSignals`) and the mesh of their lit lamps. */
export class VehicleIndicators {
  readonly signals = new TurnSignals();
  private readonly buffers = indicatorBuffers(INDICATOR_CARS);
  private readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  private count = 0;

  constructor(scene: Scene) {
    const b = this.buffers;
    const mesh = new MeshClass("vehicle-indicators", scene);
    Object.assign(new VertexData(), { positions: b.positions, colors: b.colors, uvs: b.uvs, indices: b.indices }).applyToMesh(mesh, true);
    const m = new ShaderMaterial("vehicle-indicators", scene, { vertexSource: VERTEX, fragmentSource: FRAGMENT }, {
      attributes: ["position", "color", "uv"],
      uniforms: ["view", "viewProjection", "cameraPosition", "size", "fogDensity"],
      needAlphaBlending: true,
    });
    m.alphaMode = Constants.ALPHA_ONEONE;
    m.disableDepthWrite = true;
    m.backFaceCulling = false;
    m.setFloat("size", INDICATOR_SIZE);
    m.setFloat("fogDensity", 0.02);
    mesh.material = m;
    mesh.isPickable = false;
    // Its vertices move every frame (in world space): never culled by stale bounds.
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.setEnabled(false);
    this.mesh = mesh;
    this.material = m;
  }

  /** How many cars' indicators were drawn last frame (tests, stats). */
  get drawn(): number {
    return this.mesh.isEnabled(false) ? this.count : 0;
  }

  /** Steps the flashers `dt` s on (null: the reference frame, dark) and draws the lit lamps of `cars` nearest `eye`. */
  update(cars: Iterable<SignalCar>, eye: { readonly x: number; readonly z: number }, dt: number | null, fog: number): void {
    const was = this.count;
    this.count = writeIndicators(this.signals.step(cars, dt), eye, this.buffers, was);
    if (this.count === 0) {
      if (this.mesh.isEnabled(false)) this.mesh.setEnabled(false);
      return;
    }
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, this.buffers.positions, false, false);
    this.mesh.updateVerticesData(VertexBuffer.ColorKind, this.buffers.colors, false, false);
    if (was === 0) this.mesh.setEnabled(true);
    this.material.setFloat("fogDensity", fog);
  }

  dispose(): void {
    this.mesh.dispose(false, true);
  }
}
