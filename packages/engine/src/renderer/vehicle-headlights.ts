import type { EntityId, Transform } from "@seki/core";
import { Constants, type Mesh, MeshClass, type Scene, ShaderMaterial, VertexData } from "../babylon";
import type { PointLightDef } from "../npr/lighting";
import { type HeadlightState, darknessAt, headlightsOff, stepHeadlights, thresholdShift } from "./headlight-sensor";
import { BEAM_LENGTH, type LitCar, headlightBuffers, headlightLight, nearestCars, writeHeadlights } from "./vehicle-headlight-plan";
import type { HeadLamp } from "./vehicle-lamps";

const VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
#include<instancesDeclaration>
uniform mat4 view;
uniform mat4 viewProjection;
uniform vec3 cameraPosition;
varying vec3 vColor;
varying vec3 vLocal;
varying float vDist;
varying vec3 vNormal;
varying vec3 vView;
void main(void) {
#include<instancesVertex>
#ifdef INSTANCESCOLOR
  vColor = instanceColor.rgb;
#else
  vColor = vec3(0.0);
#endif
  vLocal = position;
#ifdef GLARE
  // A sprite turned to the eye, its size the matrix's first axis, pulled towards the eye off the lamp's glass.
  vec3 centre = finalWorld[3].xyz;
  float size = length(finalWorld[0].xyz);
  vec3 right = vec3(view[0][0], view[1][0], view[2][0]);
  vec3 up = vec3(view[0][1], view[1][1], view[2][1]);
  vec3 wp = centre + (right * position.x + up * position.z) * size + normalize(cameraPosition - centre) * 0.3;
#else
  vec3 wp = (finalWorld * vec4(position, 1.0)).xyz;
#endif
  vDist = length(cameraPosition - wp);
  // The normal of a stretched shape: through the axes' inverse squared lengths (the inverse transpose of rotation × scale).
  vec3 s2 = vec3(dot(finalWorld[0].xyz, finalWorld[0].xyz), dot(finalWorld[1].xyz, finalWorld[1].xyz), dot(finalWorld[2].xyz, finalWorld[2].xyz));
  vNormal = mat3(finalWorld) * (normal / max(s2, vec3(1e-6)));
  vView = cameraPosition - wp;
  gl_Position = viewProjection * vec4(wp, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vColor;
varying vec3 vLocal;
varying float vDist;
varying vec3 vNormal;
varying vec3 vView;
uniform float fogDensity;
void main(void) {
  float a = 0.0;
#ifdef BEAM
  // Fading along the beam, grown over its first metres (PodRcr: 7 m of 38); soft at the edges seen edge-on.
  float z = clamp(vLocal.z, 0.0, 1.0);
  float near = clamp(z / ${(7 / BEAM_LENGTH).toFixed(3)}, 0.0, 1.0);
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  a = pow(1.0 - z, 1.6) * near * near * (3.0 - 2.0 * near) * pow(facing, 1.8);
#endif
#ifdef POOL
  // An ellipse with a soft rim, brightest nearer the car (z = -0.5).
  vec2 p = vLocal.xz * 2.0;
  a = pow(max(0.0, 1.0 - length(p)), 1.6) * (1.0 - 0.25 * (p.y + 1.0));
#endif
#ifdef GLARE
  float k = max(1.0 - length(vLocal.xz * 2.0), 0.0);
  a = pow(k, 2.2) * 0.8 + pow(k, 9.0) * 0.7;
#endif
  a *= exp(-fogDensity * vDist * 0.6);
  gl_FragColor = vec4(vColor * a, 1.0);
}
`;

/** The unit cone of a beam: apex ring at the origin (a little wide: the lamp's glass), along +z to radius 1 at z = 1, open. */
const coneData = (): VertexData => {
  const SIDES = 12;
  const RINGS = [0, 0.08, 0.2, 0.38, 0.6, 1];
  const TIP = 0.08;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const slope = 1 - TIP;
  const nl = Math.hypot(1, slope);
  for (const z of RINGS) {
    const r = TIP + slope * z;
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * Math.PI * 2;
      positions.push(Math.cos(a) * r, Math.sin(a) * r, z);
      normals.push(Math.cos(a) / nl, Math.sin(a) / nl, -slope / nl);
    }
  }
  for (let ring = 0; ring + 1 < RINGS.length; ring++) {
    for (let i = 0; i < SIDES; i++) {
      const a = ring * SIDES + i;
      const b = ring * SIDES + ((i + 1) % SIDES);
      indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  }
  return Object.assign(new VertexData(), { positions, normals, indices });
};

/** The unit square in x, z (−0.5..0.5) on y = 0: a pool, or a glare's sprite. */
const squareData = (): VertexData =>
  Object.assign(new VertexData(), {
    positions: [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5],
    normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    indices: [0, 2, 1, 0, 3, 2],
  });

/** One kind of instances: a mesh of thin instances on an additive material outside the G-buffer, the shadow and the glow. */
class Instances {
  readonly mesh: Mesh;
  readonly material: ShaderMaterial;

  constructor(scene: Scene, name: string, kind: "BEAM" | "POOL" | "GLARE", data: VertexData, matrices: Float32Array, colors: Float32Array) {
    const mesh = new MeshClass(name, scene);
    data.applyToMesh(mesh);
    const m = new ShaderMaterial(name, scene, { vertexSource: VERTEX, fragmentSource: FRAGMENT }, {
      attributes: ["position", "normal"],
      uniforms: ["world", "view", "viewProjection", "cameraPosition", "fogDensity"],
      defines: [kind],
      needAlphaBlending: true,
    });
    m.alphaMode = Constants.ALPHA_ONEONE;
    // No depth written: out of the G-buffer (no ink), as the lamps' halos (`PropHaloMaterial`).
    m.disableDepthWrite = true;
    m.backFaceCulling = false;
    // The pool lies on the road: drawn a little nearer than it.
    if (kind === "POOL") m.zOffset = -2;
    m.setFloat("fogDensity", 0.02);
    mesh.material = m;
    mesh.thinInstanceSetBuffer("matrix", matrices, 16, false);
    mesh.thinInstanceSetBuffer("color", colors, 4, false);
    // Never none (as the cars' smoke): a material readied with no instances loses their colour.
    mesh.thinInstanceCount = 1;
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.setEnabled(false);
    this.mesh = mesh;
    this.material = m;
  }

  /** Shows `count` instances of the buffers, or hides the mesh with none. */
  show(count: number, fog: number): void {
    if (count === 0) {
      if (this.mesh.isEnabled(false)) this.mesh.setEnabled(false);
      return;
    }
    this.mesh.thinInstanceCount = count;
    this.mesh.thinInstanceBufferUpdated("matrix");
    this.mesh.thinInstanceBufferUpdated("color");
    this.material.setFloat("fogDensity", fog);
    if (!this.mesh.isEnabled(false)) this.mesh.setEnabled(true);
  }
}

/** A car of the fleet with its lamps (`Fleet.lamps`). */
export interface CarLamps {
  readonly id: EntityId;
  readonly transform: Transform;
  readonly lamps: readonly HeadLamp[];
  readonly width: number;
}

/** What the headlights need each frame from the renderer. */
export interface HeadlightFrame {
  /** The camera's ground position, and its height. */
  readonly eye: { readonly x: number; readonly y: number; readonly z: number };
  /** The renderer's seconds since the last frame; null in the reference frame (a frozen world): the beams settle at once. */
  readonly dt: number | null;
  /** How many of the nearest lit cars get beams and pools, and out to how far (m): the far level of detail has none. */
  readonly max: number;
  readonly reach: number;
  /** The scene's fog density (the beams fade into it as the lamps' halos do). */
  readonly fog: number;
  /** The eye is under a roof: no car's point light, which would shine in through the walls (G-263). */
  readonly indoors: boolean;
  /** The car the camera chases, if any: its beam's point light first. */
  readonly chased: { readonly x: number; readonly z: number } | null;
}

/** Key of the one point light (ADR-0047's slots) the cars' headlights take. */
export const HEADLIGHT_LIGHT_KEY = "vehicle-headlight";
/** Farther than this from the eye (m) no car's beam takes the point light. */
const LIGHT_REACH = 40;
/** The point light is moved again when it moved this far (m) or its intensity this much: fewer pushes to the materials. */
const LIGHT_RELAY = 0.6;
const LIGHT_DIM_RELAY = 0.05;

/**
 * The street's cars' headlights at night (ADR-0134 stage 1): each car's twilight sensor (`headlight-sensor.ts`) with the
 * dark of the night or of a roof over it, and for the nearest lit ones the beams, pools and glares of
 * `vehicle-headlight-plan.ts` in three draw calls, with one point light ahead of the chased or nearest lit car.
 */
export class VehicleHeadlights {
  private readonly states = new Map<EntityId, HeadlightState & { shift: number; seen: boolean }>();
  private readonly buffers;
  private readonly beams: Instances;
  private readonly pools: Instances;
  private readonly glares: Instances;
  private daylight = 1;
  private lamp: PointLightDef | null = null;

  constructor(
    scene: Scene,
    max: number,
    private readonly roofOver: ((x: number, y: number, z: number) => boolean) | null,
    private readonly light: ((key: string, l: PointLightDef | null) => void) | null,
  ) {
    const b = headlightBuffers(Math.max(1, max));
    this.buffers = b;
    this.beams = new Instances(scene, "vehicle-beams", "BEAM", coneData(), b.beams, b.beamColors);
    this.pools = new Instances(scene, "vehicle-beam-pools", "POOL", squareData(), b.pools, b.poolColors);
    this.glares = new Instances(scene, "vehicle-beam-glares", "GLARE", squareData(), b.glares, b.glareColors);
  }

  /** Day 0 .. 1 (ADR-0017): the sensors' dark is 1 − it, or a roof's. */
  setDaylight(day: number): void {
    this.daylight = day;
  }

  /** Whether a car's dipped beam is on (tests, debug). */
  isOn(id: EntityId): boolean {
    return this.states.get(id)?.on ?? false;
  }

  /** How many beams, pools and glares were drawn last frame (tests, stats). */
  get drawn(): { beams: number; pools: number; glares: number } {
    const n = (i: Instances) => (i.mesh.isEnabled(false) ? i.mesh.thinInstanceCount : 0);
    return { beams: n(this.beams), pools: n(this.pools), glares: n(this.glares) };
  }

  update(cars: Iterable<CarLamps>, f: HeadlightFrame): void {
    for (const s of this.states.values()) s.seen = false;
    const lit: (LitCar & { readonly id: EntityId })[] = [];
    for (const car of cars) {
      let s = this.states.get(car.id);
      if (!s) {
        s = { ...headlightsOff(), shift: thresholdShift(car.id), seen: false };
        this.states.set(car.id, s);
      }
      s.seen = true;
      const p = car.transform.position;
      // A roof over the car is looked for only near the eye: past the beams' reach its lamps glow alike either way.
      const near = Math.hypot(p.x - f.eye.x, p.z - f.eye.z) <= f.reach;
      const covered = near && this.roofOver !== null && this.roofOver(p.x, p.y + 1.6, p.z);
      stepHeadlights(s, darknessAt(this.daylight, covered), s.shift, f.dt);
      if (s.level > 0.005) lit.push({ id: car.id, transform: car.transform, lamps: car.lamps, width: car.width, level: s.level });
    }
    for (const [id, s] of this.states) if (!s.seen) this.states.delete(id);
    const shown = nearestCars(lit, f.eye, f.max, f.reach);
    const n = writeHeadlights(shown, f.eye, this.buffers);
    this.beams.show(n.beams, f.fog);
    this.pools.show(n.pools, f.fog);
    this.glares.show(n.glares, f.fog);
    this.pointLight(shown, f);
  }

  /** One of the shader's point slots (ADR-0047) ahead of the chased car if lit, else the nearest lit one near the eye; none indoors. */
  private pointLight(shown: readonly LitCar[], f: HeadlightFrame): void {
    const set = this.light;
    if (!set) return;
    const at = f.chased;
    const chased = at ? shown.find((c) => Math.hypot(c.transform.position.x - at.x, c.transform.position.z - at.z) <= 1) : undefined;
    const first = shown[0];
    const nearest = first && Math.hypot(first.transform.position.x - f.eye.x, first.transform.position.z - f.eye.z) <= LIGHT_REACH ? first : undefined;
    const car = f.indoors ? undefined : (chased ?? nearest);
    const last = this.lamp;
    if (!car) {
      if (last) set(HEADLIGHT_LIGHT_KEY, null);
      this.lamp = null;
      return;
    }
    const next = headlightLight(car);
    if (last) {
      const moved = Math.hypot(next.position.x - last.position.x, next.position.y - last.position.y, next.position.z - last.position.z);
      if (moved < LIGHT_RELAY && Math.abs(next.intensity - last.intensity) < LIGHT_DIM_RELAY) return;
    }
    this.lamp = next;
    set(HEADLIGHT_LIGHT_KEY, next);
  }

  dispose(): void {
    for (const i of [this.beams, this.pools, this.glares]) {
      i.mesh.dispose(false, true);
    }
  }
}
