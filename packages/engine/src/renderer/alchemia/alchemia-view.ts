import type { Vec3 } from "@seki/core";
import { ALCHEMIA_CENTRE, ALCHEMIA_LIFT, ARKADY_CENTRE, ATRIUM, FOODHALL, FOODHALL_INNER, FRONT_ROOMS, LIFT_HOLE, MALL_LEVELS, P2_CORRIDOR, SKYLIGHT, STAIR_HOUSE } from "@seki/sim";
import type { Mesh, Scene } from "../../babylon";
import type { ToonMaterials } from "../../npr/toon-material";
import type { CityKit } from "../city-kit";
import { AlchemiaBuild } from "./alchemia-build";
import { AlchemiaInterior } from "./alchemia-interior";
import { GalleryDetailView } from "./gallery-detail-view";
import type { CityProps } from "../city-props";
import type { RenderQuality } from "../../npr/quality";
import { P2View, eyeInP2, eyeInShelter } from "./p2-view";
import { ParkingView } from "./parking-view";
import { PavilionLamps } from "./pavilion-lamps";
import type { CarAt } from "./parking-traffic";

/**
 * How near the eye Alchemia's outside is drawn (m from the middle of the hall or of the Arkady,
 * whichever is nearer), and the margin it goes off beyond that: from the streets round the plot and from behind the Ratusz (some 115 m), while the
 * street scenes of `npr-perf` (the Rynek's from 149 m) stay as they were. The inside is drawn only
 * within `INSIDE_DRAW` of the hall's walls (ADR-0074 §7) or `FRONT_INSIDE_DRAW` of the front's storeys (ADR-0093 O5).
 */
export const ALCHEMIA_DRAW = 135;
const ALCHEMIA_HOLD = 10;
export const INSIDE_DRAW = 45;
const INSIDE_HOLD = 5;

/**
 * How far before it is drawn (m) the game builds Alchemia, in a slice of each frame (G-2265; at once it took some
 * 400 ms of one frame, its goods as much again): the outside, then the inside, from this before `ALCHEMIA_DRAW`, the
 * shops' goods after them from this before the inside is drawn. All of it takes some 80 slices: over the 93 m from the
 * south a car at 250 km/h has 80 frames at 60 a second. What is still missing when it is to be drawn is finished in that frame.
 */
export const BUILD_AHEAD = 80;
export const GOODS_AHEAD = 80;
/** An eye that moved farther than this in a frame (m) jumped (the metro, a teleport): what it sees is built at once. */
export const EYE_JUMP = 30;

/**
 * The hall's lamp (ADR-0074 §6): warm, in the ceiling's fitting over its middle, as far as its corners
 * and only inside its walls (the toon shader's lights have no occlusion, G-263). A hand into the slab:
 * 0.4 m under the ceiling it lit its underside, a pool and a highlight seen from the floor (G-509, as G-490).
 */
const LAMP = {
  color: "#ffd2a0",
  range: 26,
  intensity: 1.0,
  position: { x: ALCHEMIA_CENTRE.x, y: FOODHALL.ceiling + 0.05, z: ALCHEMIA_CENTRE.z },
  clip: { minX: FOODHALL_INNER.minX - 0.05, maxX: FOODHALL_INNER.maxX + 0.05, minZ: FOODHALL_INNER.minZ - 0.05, maxZ: FOODHALL_INNER.maxZ + 0.05 },
} as const;
export const ALCHEMIA_LAMP_KEY = "alchemia-foodhall";
/** Over these metres up to INSIDE_DRAW the lamp fades out, so it does not go on in one step with the mesh. */
const LAMP_FADE = 10;

type Rect = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
const inRect = (r: Rect, x: number, z: number): boolean => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;

/**
 * Whether a roof is over (x, y, z) at the food hall (ADR-0074 stage 1), where no rain falls: in the
 * hall and the gallery over it (ADR-0093 O1) under its roof, in the atrium under its glass roof (30.11,
 * `SKYLIGHT`), in the lift's kiosk on the roof; not on the roof or on T1.
 */
export const hallRoofOver = (x: number, y: number, z: number): boolean => {
  if (inRect(STAIR_HOUSE, x, z) && y < FOODHALL.roof + STAIR_HOUSE.height) return true;
  if (inRect(LIFT_HOLE, x, z) && y < ALCHEMIA_LIFT.head) return true;
  const atrium = x > ATRIUM.x0 && x < ATRIUM.x1 && z > ATRIUM.z0 && z < ATRIUM.z1;
  if (atrium) return y < SKYLIGHT.y1;
  if (inRect(FOODHALL, x, z) && y < MALL_LEVELS.roof) return true;
  // The front's storeys' rooms (ADR-0093 O5): under their slabs, not on the terraces over them.
  return FRONT_ROOMS.some((r) => inRect(r, x, z) && y > r.bottom - 0.5 && y < r.top);
};

export interface AlchemiaDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  /** The city kit once it has loaded: its material and palette (ADR-0022). */
  readonly kit: () => CityKit | null;
  /** False without Lublin's map city (the hall stands on one of its squares). */
  readonly city: () => boolean;
  readonly eye: () => Vec3;
  /** The traffic's cars as drawn (P-1's shutters go up before them, ADR-0074 §4). */
  readonly cars?: () => Iterable<CarAt>;
  /** The props files once loaded: the shops' goods are their models (ADR-0098). None without them. */
  readonly props?: () => CityProps | null;
  readonly quality?: RenderQuality;
  /** The clock of the frame's slice (ms). */
  readonly now?: () => number;
}

/**
 * The front's storeys before the hall (ADR-0093 O5): their rooms are the inside's too, seen through
 * their glass (its frame only) from the square before them and from Plac Łokietka by the Ratusz, so
 * within `FRONT_INSIDE_DRAW` of them; past it (the Rynek's scene of `npr-perf` some 100 m off) not.
 */
const FRONT_BOX: Rect = { minX: 394, maxX: FOODHALL.maxX, minZ: -2, maxZ: FOODHALL.minZ };
export const FRONT_INSIDE_DRAW = 75;
const toRect = (r: Rect, e: Vec3): number => Math.hypot(Math.max(r.minX - e.x, 0, e.x - r.maxX), Math.max(r.minZ - e.z, 0, e.z - r.maxZ));
/** Horizontal distance from the eye to the hall's outline; 0 inside. */
const toHall = (e: Vec3): number => toRect(FOODHALL, e);

/**
 * Alchemia on Plac Ofiar Getta (ADR-0074 stage 1), behind the `BabylonRenderer` facade: its
 * outside (the food hall's shell, its green roof, the lift's kiosk, the terraces' steps) in one
 * mesh on the city kit's material, on within `ALCHEMIA_DRAW` (ADR-0074 §7 has 150 m: 135 keeps the Rynek's scene out); its inside (units, counters, tables,
 * stairs, signs and lights) in a second one, on near the hall only, with its lamp. One draw call
 * each (two with the G-buffer). No moon shadow and no glow layer: its neon and lit glass are
 * bright in the kit's own emissive colours.
 */
/** P-2's portal onto T2: within this of it the outside shows through it (the cutting, T2, the Arkady). */
const PORTAL = { x: (P2_CORRIDOR.minX + P2_CORRIDOR.maxX) / 2, z: P2_CORRIDOR.maxZ } as const;
const PORTAL_SIGHT = 25;

/**
 * Down in P-2's store or corridor, away from its portal, nothing of Alchemia's outside or its storeys
 * shows (slabs and earth all round; stage 5e: P-2's scene keeps its draw calls). In the shelter its
 * hatch's flight looks up at the sky: there they stay.
 */
const deepInP2 = (e: Vec3): boolean => eyeInP2(e) && !eyeInShelter(e) && Math.hypot(e.x - PORTAL.x, e.z - PORTAL.z) > PORTAL_SIGHT;

export class AlchemiaView {
  /** Its outside, its inside and the green tiers over the hall (15.11), drawn with the outside. */
  private readonly build: AlchemiaBuild;
  /** Where the eye was in the last frame; null before the first and without the map city. */
  private eyeWas: Vec3 | null = null;
  private level = 0;
  /** Its car park's P-1 under T0, near it only, and the cars on its ramp (ADR-0074 stage 4): a part of its own. */
  readonly parking: ParkingView;
  /** Its car park's P-2 under P-1 (ADR-0074 stage 5a): a part of its own. */
  readonly p2: P2View;
  /** Its interior mode with its own light (22.11): a part of its own. */
  readonly rooms: AlchemiaInterior;
  /** Its shops' goods, Blender's models (ADR-0098): drawn with the inside, a part of its own. */
  readonly goods: GalleryDetailView;
  /** The pavilion roof's camp lantern and the ladder's green lamp (23.11), near it only: a part of its own. */
  readonly roofLamps: PavilionLamps;

  constructor(private readonly deps: AlchemiaDeps) {
    this.build = new AlchemiaBuild(deps.scene);
    this.parking = new ParkingView(deps);
    this.p2 = new P2View(deps);
    this.rooms = new AlchemiaInterior(deps.materials);
    this.goods = new GalleryDetailView({ scene: deps.scene, materials: deps.materials, props: deps.props ?? (() => null), quality: deps.quality ?? "high" });
    this.roofLamps = new PavilionLamps(deps.materials);
  }

  private get outside(): Mesh | null {
    return this.build.mesh("outside");
  }

  private get tiers(): Mesh | null {
    return this.build.mesh("tiers");
  }

  private get inside(): Mesh | null {
    return this.build.mesh("inside");
  }

  /** The meshes drawn last frame and their triangles (debug, tests). */
  get stats(): { readonly meshes: number; readonly triangles: number; readonly insideTriangles: number } {
    const on = (m: Mesh | null) => (m?.isEnabled(false) ? 1 : 0);
    const tris = (m: Mesh | null) => (m ? m.getTotalIndices() / 3 : 0);
    return { meshes: on(this.outside) + on(this.inside) + on(this.tiers), triangles: tris(this.outside) + tris(this.tiers), insideTriangles: tris(this.inside) };
  }

  /** Call once per frame before rendering, with the frame's slice for building (ms); Infinity (a game stepped by hand, the loading screen): all that is drawn at once. */
  update(slice = Infinity): void {
    const kit = this.deps.kit();
    const e = this.deps.eye();
    if (!kit || !this.deps.city()) {
      this.eyeWas = null;
      this.show(false, false);
      this.rooms.update(e, false);
      this.roofLamps.update(e, false);
      return;
    }
    const far = Math.min(Math.hypot(e.x - ALCHEMIA_CENTRE.x, e.z - ALCHEMIA_CENTRE.z), Math.hypot(e.x - ARKADY_CENTRE.x, e.z - ARKADY_CENTRE.z));
    const near = toHall(e);
    const out = !deepInP2(e) && far < ALCHEMIA_DRAW + (this.outside?.isEnabled(false) ? ALCHEMIA_HOLD : 0);
    // Down in P-2 or the shelter the hall over it is behind its slabs: its inside off (its draw calls with it).
    const hold = this.inside?.isEnabled(false) ? INSIDE_HOLD : 0;
    const inn = !eyeInP2(e) && (near < INSIDE_DRAW + hold || toRect(FRONT_BOX, e) < FRONT_INSIDE_DRAW + hold);
    const was = this.eyeWas;
    this.eyeWas = { x: e.x, y: e.y, z: e.z };
    const jumped = !was || Math.hypot(e.x - was.x, e.z - was.z) > EYE_JUMP;
    if (slice === Infinity || jumped) {
      if (out || inn) this.build.run(kit, ["outside", "tiers", "inside"], () => false);
    } else this.buildAhead(kit, slice, { out, inn, near: far < ALCHEMIA_DRAW + BUILD_AHEAD, goods: near < INSIDE_DRAW + GOODS_AHEAD || toRect(FRONT_BOX, e) < FRONT_INSIDE_DRAW + GOODS_AHEAD });
    // Under the hall in P-2's corridor its lamp would light the corridor through the floor (G-263): off.
    this.show(out, inn, eyeInP2(e) ? 0 : Math.max(0, Math.min(1, (INSIDE_DRAW - near) / LAMP_FADE)));
    // Down in P-2, its tunnel or the shelter the interior mode holds with the hall's inside off: their own lamps light them.
    this.rooms.update(e, (inn && this.inside !== null) || eyeInP2(e));
    this.roofLamps.update(e, !eyeInP2(e));
  }

  /** A frame of play: what is drawn now is finished, then what the eye comes near is built on for the rest of the slice. */
  private buildAhead(kit: CityKit, slice: number, at: { readonly out: boolean; readonly inn: boolean; readonly near: boolean; readonly goods: boolean }): void {
    const now = this.deps.now ?? (() => performance.now());
    const until = now() + slice;
    if (at.out) this.build.run(kit, ["outside", "tiers"], () => false);
    if (at.inn) this.build.run(kit, ["inside"], () => false);
    const stop = () => now() >= until;
    if (stop() || !(at.near || at.goods)) return;
    if (this.build.run(kit, ["outside", "tiers", "inside"], stop) && at.goods && !stop()) this.goods.prepare(stop);
  }

  /** All it has made or has under way goes, and its lamp. */
  dispose(): void {
    this.show(false, false);
    this.build.dispose();
    this.goods.dispose();
  }

  private show(out: boolean, inn: boolean, fade = 0): void {
    if (this.outside && this.outside.isEnabled(false) !== out) this.outside.setEnabled(out);
    if (this.tiers && this.tiers.isEnabled(false) !== out) this.tiers.setEnabled(out);
    if (this.inside && this.inside.isEnabled(false) !== inn) this.inside.setEnabled(inn);
    this.goods.show(inn && this.inside !== null);
    const level = inn && this.inside !== null ? fade : 0;
    if (level === this.level) return;
    this.level = level;
    if (level > 0) this.deps.materials.addLight(ALCHEMIA_LAMP_KEY, { ...LAMP, intensity: LAMP.intensity * level });
    else this.deps.materials.removeLight(ALCHEMIA_LAMP_KEY);
  }
}
