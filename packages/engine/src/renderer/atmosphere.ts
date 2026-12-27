import { Color3, Color4, Constants, DynamicTexture, type Mesh, MeshBuilder, MeshClass, ParticleSystem, type Scene, ShaderMaterial, Vector3 } from "../babylon";
import { DUSK, DUSK_SKY_GLSL } from "../npr/dusk-look";
import { NEON } from "../npr/neon-look";
import { type LightingRig, mixHex } from "../npr/lighting";
import { STREET_FIELD_GLSL, WATER_GLSL } from "../npr/water-mask";

const SKY_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
#ifdef DUSK
uniform mat4 world;
varying float vHigh;
#endif
varying vec3 vDir;
void main(void) {
  vDir = position;
  gl_Position = worldViewProjection * vec4(position, 1.0);
#ifdef DUSK
  // The dome goes with the eye: how high over the city that is.
  vHigh = world[3].y;
#endif
}
`;

/** The sky's cloud before the weather (ADR-0112): a rainy night's, the reference frame's (0.85). */
export const SKY_CLOUD = 0.85;

/**
 * The dome's cloud noise (ADR-0112, G-1050): the plane's coordinates per unit of `xz / y` and their
 * offset. At 0.35 the sky over 25° fell in one or two cells of the noise, no banks there; the offset
 * puts the zenith on the noise's median (0.53), where (3.1; 7.7) left it bare in every weather (0.38).
 */
export const CLOUD_UV_SCALE = 1.4;
export const CLOUD_UV_OFFSET: readonly [number, number] = [5.4, 5.7];

/**
 * The cloud banks' thresholds on the dome's noise by the weather's cloud, as points between which
 * they run straight (ADR-0112 §4). Read off the noise's quantiles over the dome (10th 0.34, median
 * 0.49, 95th 0.70): a clear sky's cloud (0.35) leaves wisps on the crests over it (2% of the dome,
 * 6% round the zenith); an overcast one's (0.7) a third of it, well past a clear sky's and short of
 * the rain's (G-1052: on the straight line between them it drew a fifth, near a clear sky); `SKY_CLOUD`
 * keeps the reference frame's 0.42–0.62 (half of it); a storm's
 * (0.95) sits under the 10th, a closed lid (98%). Pattern: coverage as a threshold on cloud noise, as procedural skies drive it from the weather.
 */
const CLOUD_BANKS: readonly (readonly [number, number, number])[] = [
  [0, 0.82, 0.97],
  [0.35, 0.7, 0.85],
  [0.7, 0.46, 0.64],
  [SKY_CLOUD, 0.42, 0.62],
  [0.95, 0.1, 0.32],
  [1, 0, 0.22],
];

export const cloudBanks = (cloud: number): readonly [number, number] => {
  const c = Math.max(0, Math.min(1, cloud));
  const k = Math.max(1, CLOUD_BANKS.findIndex(([at]) => at >= c));
  const [a, loA, hiA] = CLOUD_BANKS[k - 1] ?? [0, 0, 0];
  const [b, loB, hiB] = CLOUD_BANKS[k] ?? [1, 0, 0];
  const t = (c - a) / (b - a);
  return [loA + (loB - loA) * t, hiA + (hiB - hiA) * t];
};

/**
 * How bright the sky flashes `t` seconds after a strike of `strength` (ADR-0112): a lightning's two
 * strokes, 0.06 s and 0.1 s, the second 0.18 s after the first, as a return stroke and a re-strike
 * look. With reduced flashes (ADR-0028) one soft swell of a quarter of it, no strobe.
 */
export const lightningFlash = (t: number, strength: number, reduced: boolean): number => {
  if (t < 0 || strength <= 0) return 0;
  const k = reduced ? 0.25 * strength * Math.sin(Math.min(1, t / 1.2) * Math.PI) : strength * (Math.exp(-t / 0.06) + (t >= 0.18 ? 0.6 * Math.exp(-(t - 0.18) / 0.1) : 0));
  return k < 0.002 ? 0 : Math.min(1.6, k);
};

/** Night sky over a lit city: dark zenith, warm-teal city glow at the horizon, under-lit cloud banks. */
export const SKY_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 cityGlow;
uniform vec3 cloudLit;
/** A strike of lightning (ADR-0112): the cloud banks lit from inside, the whole dome a little. */
uniform float flash;
/** The cloud banks' thresholds on their noise (ADR-0112, \`cloudBanks\`): lower, more of the sky is cloud. */
uniform float coverLo;
uniform float coverHi;
#ifdef DUSK
/** How much of the night's dusk there is (ADR-0143 P1b). */
uniform float duskNow;
/** How high the eye is (m). */
varying float vHigh;
#endif
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main(void) {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.1, 1.0);
  vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.55, h));
  col += cityGlow * pow(1.0 - clamp(h, 0.0, 1.0), 6.0);
  // Cloud banks projected on a plane, lit from below by the city.
  // G-1050: \`CLOUD_UV_SCALE\` and \`CLOUD_UV_OFFSET\`, the banks across the dome and over the zenith.
  vec2 uv = d.xz / max(d.y, 0.08) * ${CLOUD_UV_SCALE.toFixed(2)};
  float c = smoothstep(coverLo, coverHi, fbm(uv + vec2(${CLOUD_UV_OFFSET.map((v) => v.toFixed(2)).join(", ")})));
  float lit = pow(1.0 - clamp(h, 0.0, 1.0), 2.0);
#ifdef DUSK
${DUSK_SKY_GLSL}  col = mix(col, clouds * (0.7 + 0.3 * lit), c * smoothstep(0.04, 0.25, h) * 0.9);
#else
  col = mix(col, cloudLit * (0.7 + 0.3 * lit), c * smoothstep(0.04, 0.25, h) * 0.9);
#endif
  col += vec3(0.62, 0.68, 0.85) * flash * (0.3 + 0.7 * c);
  gl_FragColor = vec4(col, 1.0);
}
`;

const CONE_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
uniform mat4 world;
uniform mat4 viewProjection;
uniform vec3 cameraPosition;
varying float vFacing;
varying float vHeight;
void main(void) {
  vec4 wp = world * vec4(position, 1.0);
  vec3 n = normalize(mat3(world) * normal);
  vFacing = abs(dot(n, normalize(cameraPosition - wp.xyz)));
  vHeight = position.y;
  gl_Position = viewProjection * wp;
}
`;

/** Fake volumetric light: brightest along the view axis of the cone, fading towards the ground. */
const CONE_FRAGMENT = /* glsl */ `
precision highp float;
varying float vFacing;
varying float vHeight;
uniform vec3 lightColor;
uniform float intensity;
uniform float coneHeight;
void main(void) {
  float t = clamp(vHeight / coneHeight + 0.5, 0.0, 1.0);
  float a = pow(vFacing, 2.5) * mix(0.15, 1.0, t) * intensity;
  gl_FragColor = vec4(lightColor * a, a);
}
`;

const STREAK_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 world;
uniform mat4 worldViewProjection;
varying vec2 vUV;
varying vec2 vGround;
void main(void) {
  vUV = uv;
  vGround = (world * vec4(position, 1.0)).xz;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}
`;

/**
 * Neon reflected in wet asphalt: broken vertical streaks fading away from the source, strongest
 * where the street's water mask (ADR-0084) says the water stands.
 */
const STREAK_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUV;
varying vec2 vGround;
uniform vec3 lightColor;
uniform float intensity;
uniform float time;
float hash(float x) { return fract(sin(x * 91.7) * 43758.5453); }
${WATER_GLSL}
void main(void) {
  float across = 1.0 - abs(vUV.x * 2.0 - 1.0);
  float along = 1.0 - vUV.y;
  // Smoothly interpolated lanes: fine broken streaks instead of hard bands up close.
  float x = vUV.x * 36.0;
  float lane = floor(x);
  float k = smoothstep(0.0, 1.0, fract(x));
  float h = mix(hash(lane), hash(lane + 1.0), k);
  float ripple = 0.6 + 0.4 * sin(vUV.y * 52.0 + h * 6.28 + time * 1.7);
  float streaks = mix(0.25, 1.0, h * h) * ripple;
  float wet = mix(0.85, 1.4, waterStanding(${STREET_FIELD_GLSL}, vGround));
  float a = pow(across, 1.6) * pow(along, 1.4) * streaks * wet * intensity;
  gl_FragColor = vec4(lightColor * a, a);
}
`;

const additive = (scene: Scene, name: string, vertex: string, fragment: string, uniforms: string[], attributes: string[]): ShaderMaterial => {
  const m = new ShaderMaterial(name, scene, { vertexSource: vertex, fragmentSource: fragment }, { attributes, uniforms, needAlphaBlending: true });
  m.alphaMode = Constants.ALPHA_ONEONE;
  m.disableDepthWrite = true;
  m.backFaceCulling = false;
  return m;
};

interface Flicker {
  readonly material: { emissiveColor: Color3 };
  readonly base: Color3;
  readonly seed: number;
}

/** Sky dome diameter; its radius must stay inside the camera's far plane (CameraRig: maxZ 320). */
export const SKY_DIAMETER = 600;

const NIGHT_ZENITH = "#03060b";
/** The city's glow over the horizon. */
export const CITY_GLOW = "#2c2a33";
export const DAY_ZENITH = "#5d6b7c";
const NIGHT_CLOUDS = "#3a3442";
const DAY_CLOUDS = "#a3a9b4";
/** A storm's cloud by day (G-1053): a slate under the sun, darker than the clear sky's zenith. */
const STORM_DAY_CLOUDS = "#4c525c";

/**
 * The cloud undersides' colour by daylight and the weather's cloud (ADR-0112, G-1053): pale by day,
 * dark by night as before; by day a thicker cloud than `SKY_CLOUD` darkens towards a storm's slate,
 * for a lid of cloud lets less sun through (a cumulonimbus' base is dark under the sun). At night
 * the city lights them from below whatever their thickness, so they keep `NIGHT_CLOUDS`.
 */
export const cloudColour = (daylight: number, cloud: number): string => {
  const t = Math.max(0, Math.min(1, daylight));
  const heavy = Math.max(0, Math.min(1, (cloud - SKY_CLOUD) / (1 - SKY_CLOUD)));
  return mixHex(NIGHT_CLOUDS, mixHex(DAY_CLOUDS, STORM_DAY_CLOUDS, heavy), t);
};

/**
 * Everything that makes the street read as a place at night rather than boxes in fog: sky,
 * light shafts under lamps, neon reflections on wet asphalt, flickering signs. The distant city
 * is FarCity (ADR-0027).
 * Purely presentational; none of it exists in the simulation.
 */
export class Atmosphere {
  private readonly coneMaterials = new Map<string, ShaderMaterial>();
  private readonly streakMaterials = new Map<string, ShaderMaterial>();
  private readonly flickers: Flicker[] = [];
  private time = 0;
  private sky: ShaderMaterial | null = null;
  /** The sky dome; follows the camera (never frozen). */
  skyMesh: Mesh | null = null;
  /** Meshes that must stay out of the G-buffer, shadow and picking. */
  readonly decorative: Mesh[] = [];

  constructor(
    private readonly scene: Scene,
    rig: LightingRig,
    /** The dusk of the trial look (ADR-0143 P1b) is compiled into the sky. */
    private readonly dusk = false,
    /** The neons' light (P1d-2) is: it has a clearer plum over the roofs. */
    private readonly neons = false,
  ) {
    this.buildSky(rig);
  }

  /** A light shaft from a lamp head down to the street. */
  addLightCone(name: string, top: Vector3, color: string, height = 4.8): Mesh {
    const cone = MeshBuilder.CreateCylinder(name, { height, diameterTop: 0.3, diameterBottom: 4.2, tessellation: 24, cap: MeshClass.NO_CAP }, this.scene);
    cone.position.set(top.x, top.y - height / 2, top.z);
    cone.material = this.material(this.coneMaterials, color, () => {
      const m = additive(this.scene, `cone-${color}`, CONE_VERTEX, CONE_FRAGMENT, ["world", "viewProjection", "cameraPosition", "lightColor", "intensity", "coneHeight"], ["position", "normal"]);
      m.setColor3("lightColor", Color3.FromHexString(color));
      m.setFloat("intensity", 0.22);
      m.setFloat("coneHeight", height);
      return m;
    });
    return this.decorate(cone);
  }

  /**
   * A reflection streak on the ground at `at.y` in front of a light source. `towards` is the horizontal
   * direction the streak runs (away from the wall, into the street).
   */
  addReflection(name: string, at: Vector3, towards: Vector3, width: number, length: number, color: string, intensity = 0.5): Mesh {
    const plane = MeshBuilder.CreateGround(name, { width, height: length }, this.scene);
    const dir = new Vector3(towards.x, 0, towards.z).normalize();
    plane.position.set(at.x + dir.x * (length / 2), at.y + 0.03, at.z + dir.z * (length / 2));
    // The plane's local +Z is its length axis; point it along `dir` (uv.y = 0 at the far end).
    plane.rotation.y = Math.atan2(-dir.x, -dir.z);
    plane.material = this.material(this.streakMaterials, `${color}:${intensity}`, () => {
      const m = additive(this.scene, `streak-${color}`, STREAK_VERTEX, STREAK_FRAGMENT, ["world", "worldViewProjection", "lightColor", "intensity", "time"], ["position", "uv"]);
      m.setColor3("lightColor", Color3.FromHexString(color));
      m.setFloat("intensity", intensity);
      return m;
    });
    return this.decorate(plane);
  }

  /** Registers a neon material that sputters now and then. */
  addFlicker(material: { emissiveColor: Color3 }, seed: number): void {
    this.flickers.push({ material, base: material.emissiveColor.clone(), seed });
  }

  /** Takes back a light cone or reflection (its prop streamed out). Shared materials stay. */
  removeDecoration(mesh: Mesh): void {
    const i = this.decorative.indexOf(mesh);
    if (i >= 0) this.decorative.splice(i, 1);
    mesh.dispose();
  }

  /**
   * Time of day (ADR-0017): the sky follows the rig's haze; the zenith
   * and the cloud undersides pale with daylight. Uniforms only, the shaders stay as they are.
   */
  setDaylight(rig: LightingRig, daylight: number): void {
    const t = Math.max(0, Math.min(1, daylight));
    this.sky?.setColor3("zenith", Color3.FromHexString(mixHex(NIGHT_ZENITH, DAY_ZENITH, t)));
    this.sky?.setColor3("horizon", Color3.FromHexString(rig.fogColor));
    if (this.dusk) this.sky?.setFloat("duskNow", 1 - t);
    this.daylight = t;
    this.sky?.setColor3("cloudLit", Color3.FromHexString(cloudColour(t, this.cloud)));
  }

  removeFlicker(material: { emissiveColor: Color3 }): void {
    const i = this.flickers.findIndex((f) => f.material === material);
    if (i >= 0) this.flickers.splice(i, 1);
  }

  /** Accessibility (ADR-0028): signs stop sputtering, reflections stop rippling. */
  reduceFlicker = false;
  /** The last strike of lightning: seconds since it and how bright (ADR-0112). */
  private strikeAge = Infinity;
  private strikeStrength = 0;

  /** How much of the sky is cloud (ADR-0112 `Weather.cloud`); the look before the weather until it is set. */
  private cloud = SKY_CLOUD;
  /** The last daylight (`setDaylight`), for the clouds' colour on a change of the weather. */
  private daylight = 0;

  /** The weather's cloud (ADR-0112): the dome's cloud banks thicken or thin; applied only on a change. */
  setCloud(cloud: number): void {
    const c = Math.max(0, Math.min(1, cloud));
    if (Math.abs(c - this.cloud) < 0.01) return;
    this.cloud = c;
    const [lo, hi] = cloudBanks(c);
    this.sky?.setFloat("coverLo", lo);
    this.sky?.setFloat("coverHi", hi);
    this.sky?.setColor3("cloudLit", Color3.FromHexString(cloudColour(this.daylight, c)));
  }

  /** A strike of lightning (ADR-0112): the sky flashes, softly with reduced flashes (ADR-0028). */
  strike(strength: number): void {
    this.strikeAge = 0;
    this.strikeStrength = Math.max(0, Math.min(1, strength));
  }

  update(dt: number, frozen: boolean): void {
    if (frozen) return;
    this.time += dt;
    if (this.strikeAge !== Infinity) {
      this.strikeAge += dt;
      const k = lightningFlash(this.strikeAge, this.strikeStrength, this.reduceFlicker);
      this.sky?.setFloat("flash", k);
      if (k === 0 && this.strikeAge > 1) this.strikeAge = Infinity;
    }
    for (const m of this.streakMaterials.values()) m.setFloat("time", this.time);
    for (const f of this.flickers) {
      if (this.reduceFlicker) {
        f.material.emissiveColor.copyFrom(f.base);
        continue;
      }
      // Mostly steady; every few seconds a burst of short dropouts.
      const cycle = (this.time + f.seed * 3.7) % 6.5;
      const burst = cycle > 5.6 && Math.sin(this.time * 47 + f.seed) > 0.1;
      const k = burst ? 0.18 : 1;
      f.material.emissiveColor.set(f.base.r * k, f.base.g * k, f.base.b * k);
    }
  }

  private material(cache: Map<string, ShaderMaterial>, key: string, make: () => ShaderMaterial): ShaderMaterial {
    let m = cache.get(key);
    if (!m) {
      m = make();
      cache.set(key, m);
    }
    return m;
  }

  private decorate(mesh: Mesh, freeze = true): Mesh {
    mesh.isPickable = false;
    if (freeze) mesh.freezeWorldMatrix();
    this.decorative.push(mesh);
    return mesh;
  }

  private buildSky(rig: LightingRig): void {
    const sky = MeshBuilder.CreateSphere("sky", { diameter: SKY_DIAMETER, segments: 24, sideOrientation: MeshClass.BACKSIDE }, this.scene);
    const m = new ShaderMaterial("sky", this.scene, { vertexSource: SKY_VERTEX, fragmentSource: SKY_FRAGMENT }, {
      attributes: ["position"],
      uniforms: ["worldViewProjection", "zenith", "horizon", "cityGlow", "cloudLit", "flash", "coverLo", "coverHi", ...(this.dusk ? ["duskNow", "world"] : [])],
      ...(this.dusk ? { defines: [DUSK, ...(this.neons ? [NEON] : [])] } : {}),
    });
    if (this.dusk) m.setFloat("duskNow", 1);
    m.setColor3("zenith", Color3.FromHexString(NIGHT_ZENITH));
    m.setColor3("horizon", Color3.FromHexString(rig.fogColor));
    m.setColor3("cityGlow", Color3.FromHexString(CITY_GLOW));
    m.setColor3("cloudLit", Color3.FromHexString(NIGHT_CLOUDS));
    m.setFloat("flash", 0);
    const [lo, hi] = cloudBanks(this.cloud);
    m.setFloat("coverLo", lo);
    m.setFloat("coverHi", hi);
    m.disableDepthWrite = true;
    sky.material = m;
    this.sky = m;
    // infiniteDistance re-centres the dome on the camera every frame, which a frozen world
    // matrix would stop: the dome then stays where the camera was at start-up and, a hundred
    // metres away (the market, the deck), its far side falls behind the far plane and the clear
    // colour shows through as a dark disc.
    sky.infiniteDistance = true;
    sky.renderingGroupId = 0;
    this.decorate(sky, false);
    this.skyMesh = sky;
  }
}

/** Soft round sprite for steam. */
const puffTexture = (scene: Scene): DynamicTexture => {
  const tex = new DynamicTexture("puff-tex", { width: 64, height: 64 }, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(0.5, "rgba(255,255,255,0.2)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  tex.update();
  tex.hasAlpha = true;
  return tex;
};

/** Steam rising from a vent or manhole, tinted by the street light around it. */
export const createSteam = (scene: Scene, at: Vector3, tint: Color4, rate = 18): ParticleSystem => {
  const ps = new ParticleSystem(`steam-${at.x}-${at.z}`, 120, scene);
  ps.particleTexture = puffTexture(scene);
  ps.emitter = at.clone();
  ps.minEmitBox = new Vector3(-0.3, 0, -0.3);
  ps.maxEmitBox = new Vector3(0.3, 0.05, 0.3);
  ps.direction1 = new Vector3(-0.15, 1, -0.1);
  ps.direction2 = new Vector3(0.2, 1, 0.15);
  ps.minEmitPower = 0.5;
  ps.maxEmitPower = 0.9;
  ps.minLifeTime = 2.5;
  ps.maxLifeTime = 4;
  ps.minSize = 0.6;
  ps.maxSize = 1.1;
  ps.addSizeGradient(0, 0.6);
  ps.addSizeGradient(1, 2.4);
  ps.emitRate = rate;
  ps.color1 = tint;
  ps.color2 = new Color4(tint.r * 0.8, tint.g * 0.9, tint.b, tint.a * 0.8);
  ps.colorDead = new Color4(tint.r, tint.g, tint.b, 0);
  ps.gravity = new Vector3(0.25, 0.1, 0);
  ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  ps.minAngularSpeed = -0.4;
  ps.maxAngularSpeed = 0.4;
  ps.start();
  return ps;
};

/** Half the side of the splashes' box round the camera, metres. */
const SPLASH_REACH = 9;

/**
 * Raindrops bouncing off the asphalt in a box around the camera. None under a roof (`roofOver`:
 * a gate's passage, a metro pavilion and its hall, G-331): a splash born there goes far under
 * the ground, as the rain's drops end at a roof.
 */
export const createSplashes = (scene: Scene, roofOver?: (x: number, y: number, z: number) => boolean): { system: ParticleSystem; follow: (p: Vector3, ground?: number) => void } => {
  const tex = new DynamicTexture("splash-tex", { width: 16, height: 16 }, scene, false);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "rgba(210,235,255,0.9)";
  ctx.beginPath();
  ctx.arc(8, 8, 3, 0, Math.PI * 2);
  ctx.fill();
  tex.update();
  tex.hasAlpha = true;
  const ps = new ParticleSystem("splashes", 900, scene);
  ps.particleTexture = tex;
  const emitter = new Vector3(0, 0.02, 0);
  ps.emitter = emitter;
  ps.minEmitBox = new Vector3(-SPLASH_REACH, 0, -SPLASH_REACH);
  ps.maxEmitBox = new Vector3(SPLASH_REACH, 0, SPLASH_REACH);
  if (roofOver) {
    // The box's own start, then out of sight under a roof: a new splash is drawn before any update.
    ps.startPositionFunction = (_world, at) => {
      at.set(emitter.x + (Math.random() * 2 - 1) * SPLASH_REACH, emitter.y, emitter.z + (Math.random() * 2 - 1) * SPLASH_REACH);
      if (roofOver(at.x, at.y + 0.1, at.z)) at.y = -1e4;
    };
  }
  ps.direction1 = new Vector3(-0.6, 1, -0.6);
  ps.direction2 = new Vector3(0.6, 1.4, 0.6);
  ps.minEmitPower = 0.8;
  ps.maxEmitPower = 1.5;
  ps.minLifeTime = 0.12;
  ps.maxLifeTime = 0.22;
  ps.minSize = 0.025;
  ps.maxSize = 0.05;
  ps.emitRate = 2200;
  ps.gravity = new Vector3(0, -9.8, 0);
  ps.color1 = new Color4(0.7, 0.85, 1, 0.6);
  ps.color2 = new Color4(0.8, 0.9, 1, 0.4);
  ps.colorDead = new Color4(0.8, 0.9, 1, 0);
  ps.blendMode = ParticleSystem.BLENDMODE_ADD;
  ps.start();
  // On the ground under the camera: the feet of whoever it follows (the terrain of ADR-0042).
  return { system: ps, follow: (p, ground = 0) => emitter.set(p.x, ground + 0.02, p.z) };
};
