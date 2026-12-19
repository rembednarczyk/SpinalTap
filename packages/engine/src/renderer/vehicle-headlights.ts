import type { EntityId, Transform } from "@seki/core";
import { Constants, type Mesh, MeshClass, type Scene, ShaderMaterial, VertexBuffer, VertexData } from "../babylon";
import type { PointLightDef } from "../npr/lighting";
import { type HeadlightState, darknessAt, headlightsOff, stepHeadlights, thresholdShift } from "./headlight-sensor";
import { BEAM, BEAM_LENGTH, GLARE, type GroundAt, type HeadlightBuffers, type LitCar, POOL, easeGrade, gradeOf, headlightBuffers, headlightLight, nearestCars, writeHeadlights } from "./vehicle-headlight-plan";
import type { HeadLamp } from "./vehicle-lamps";

const VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;
attribute vec2 uv;
attribute vec2 uv2;
uniform mat4 view;
uniform mat4 viewProjection;
uniform vec3 cameraPosition;
varying vec3 vColor;
varying vec2 vUV;
varying float vKind;
varying float vDist;
varying vec3 vNormal;
varying vec3 vView;
varying float vOver;
void main(void) {
  vKind = uv2.x;
  vOver = uv2.y;
  vUV = uv;
  vColor = color.rgb;
  vec3 p = position;
  if (vKind > ${GLARE - 0.5}) {
    // A glare: a sprite turned to the eye, pulled towards it off the lamp's glass.
    vec3 right = vec3(view[0][0], view[1][0], view[2][0]);
    vec3 up = vec3(view[0][1], view[1][1], view[2][1]);
    p += (right * uv.x + up * uv.y) * uv2.y + normalize(cameraPosition - position) * 0.3;
  }
  vDist = length(cameraPosition - p);
  vNormal = normal;
  vView = cameraPosition - p;
  gl_Position = viewProjection * vec4(p, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vColor;
varying vec2 vUV;
varying float vKind;
varying float vDist;
varying vec3 vNormal;
varying vec3 vView;
varying float vOver;
uniform float fogDensity;
void main(void) {
  float a;
  if (vKind < ${BEAM + 0.5}) {
    // Fading along the beam, grown over its first metres (PodRcr: 7 m of 38); soft at the edges seen edge-on.
    float z = clamp(vUV.x, 0.0, 1.0);
    float near = clamp(z / ${(7 / BEAM_LENGTH).toFixed(3)}, 0.0, 1.0);
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    a = pow(1.0 - z, 1.6) * near * near * (3.0 - 2.0 * near) * pow(facing, 1.8);
    // Out towards the road (its height over it): where the asphalt meets the cone no line shows (G-1683).
    a *= smoothstep(0.02, 0.5, vOver);
  } else if (vKind < ${POOL + 0.5}) {
    // An ellipse with a soft rim, brightest nearer the car (v = -0.5).
    vec2 p = vUV * 2.0;
    a = pow(max(0.0, 1.0 - length(p)), 1.6) * (1.0 - 0.25 * (p.y + 1.0));
  } else {
    float k = max(1.0 - length(vUV * 2.0), 0.0);
    a = pow(k, 2.2) * 0.8 + pow(k, 9.0) * 0.7;
  }
  a *= exp(-fogDensity * vDist * 0.6);
  gl_FragColor = vec4(vColor * a, 1.0);
}
`;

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
  /** The road's height under a point (the map's terrain), for the grade the beams and pools follow; null: level. */
  readonly groundAt: GroundAt | null;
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
  /** Each car's sensor, its threshold's shift, whether it was seen this frame and its eased grade (null: not read yet). */
  private readonly states = new Map<EntityId, HeadlightState & { shift: number; seen: boolean; grade: number | null }>();
  private readonly buffers: HeadlightBuffers;
  private readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  /** Cars drawn last frame. */
  private count = 0;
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
    const mesh = new MeshClass("vehicle-beams", scene);
    Object.assign(new VertexData(), { positions: b.positions, normals: b.normals, colors: b.colors, uvs: b.uvs, uvs2: b.uvs2, indices: b.indices }).applyToMesh(mesh, true);
    const m = new ShaderMaterial("vehicle-beams", scene, { vertexSource: VERTEX, fragmentSource: FRAGMENT }, {
      attributes: ["position", "normal", "color", "uv", "uv2"],
      uniforms: ["view", "viewProjection", "cameraPosition", "fogDensity"],
      needAlphaBlending: true,
    });
    m.alphaMode = Constants.ALPHA_ONEONE;
    // No depth written: out of the G-buffer (no ink), as the lamps' halos (`PropHaloMaterial`).
    m.disableDepthWrite = true;
    m.backFaceCulling = false;
    // The pools lie on the road: drawn a little nearer than it.
    m.zOffset = -2;
    m.setFloat("fogDensity", 0.02);
    mesh.material = m;
    mesh.isPickable = false;
    // Its vertices move every frame (in world space): never culled by stale bounds.
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.setEnabled(false);
    this.mesh = mesh;
    this.material = m;
  }

  /** Day 0 .. 1 (ADR-0017): the sensors' dark is 1 − it, or a roof's. */
  setDaylight(day: number): void {
    this.daylight = day;
  }

  /** The vertices written last frame (tests). */
  get vertices(): HeadlightBuffers {
    return this.buffers;
  }

  /** Whether a car's dipped beam is on (tests, debug). */
  isOn(id: EntityId): boolean {
    return this.states.get(id)?.on ?? false;
  }

  /** How many cars' beams and pools were drawn last frame (tests, stats). */
  get drawn(): number {
    return this.mesh.isEnabled(false) ? this.count : 0;
  }

  update(cars: Iterable<CarLamps>, f: HeadlightFrame): void {
    for (const s of this.states.values()) s.seen = false;
    const lit: (LitCar & { readonly id: EntityId })[] = [];
    for (const car of cars) {
      let s = this.states.get(car.id);
      // A car new to the view (come in, a save loaded at night, a jump of the camera) comes in as its lamps are, without
      // their start: else a whole street lit at once would flash at once (G-1684).
      const first = !s;
      if (!s) {
        s = { ...headlightsOff(), shift: thresholdShift(car.id), seen: false, grade: null };
        this.states.set(car.id, s);
      }
      s.seen = true;
      const p = car.transform.position;
      // A roof over the car is looked for only near the eye: past the beams' reach its lamps glow alike either way.
      const near = Math.hypot(p.x - f.eye.x, p.z - f.eye.z) <= f.reach;
      const covered = near && this.roofOver !== null && this.roofOver(p.x, p.y + 1.6, p.z);
      stepHeadlights(s, darknessAt(this.daylight, covered), s.shift, first ? null : f.dt);
      if (s.level <= 0.005 || !near) {
        // Back in reach (or lit again) its grade is read anew, not eased from where it left.
        s.grade = null;
        continue;
      }
      // The road's grade eased in time: where it is read off changes (a deck's end, the map's edge) without a jump (G-1684).
      s.grade = easeGrade(s.grade ?? 0, gradeOf(car.transform, f.groundAt), s.grade === null ? null : f.dt);
      lit.push({ id: car.id, transform: car.transform, lamps: car.lamps, width: car.width, level: s.level, grade: s.grade });
    }
    for (const [id, s] of this.states) if (!s.seen) this.states.delete(id);
    const shown = nearestCars(lit, f.eye, f.max, f.reach);
    this.show(writeHeadlights(shown, f.eye, this.buffers, this.count, f.groundAt), f.fog);
    this.pointLight(shown, f);
  }

  /** Uploads the `n` cars' vertices (and those folded since last frame), or hides the mesh with none. */
  private show(n: number, fog: number): void {
    const was = this.count;
    this.count = n;
    if (n === 0) {
      if (this.mesh.isEnabled(false)) this.mesh.setEnabled(false);
      return;
    }
    const b = this.buffers;
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, b.positions, false, false);
    this.mesh.updateVerticesData(VertexBuffer.NormalKind, b.normals, false, false);
    this.mesh.updateVerticesData(VertexBuffer.ColorKind, b.colors, false, false);
    this.mesh.updateVerticesData(VertexBuffer.UVKind, b.uvs, false, false);
    this.mesh.updateVerticesData(VertexBuffer.UV2Kind, b.uvs2, false, false);
    if (was === 0) this.mesh.setEnabled(true);
    this.material.setFloat("fogDensity", fog);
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
    this.mesh.dispose(false, true);
  }
}
