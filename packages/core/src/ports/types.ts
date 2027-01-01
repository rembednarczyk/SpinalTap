import type { MeleeMove } from "../combat/melee";
import type { Vec3 } from "../math/vec3";
import type { BuildingUse, GroundPoint, GroundSurface, RoadMarkingKind, StreetPropItem, TerrainGrid, TerrainOpenSides } from "../world/city-geo";
import type { VenueKind } from "../world/venues";
import type { GarmentLook, GarmentSlot, Rarity, WeaponLook, WeaponSlot } from "../items/types";
import type { W3StationId } from "../contracts/sabotage-loud";
import type { CastKey } from "./cast";
import type { StruckPose } from "./struck";

export type EntityId = number;

export type CameraMode = "FPP" | "TPP";

/** The move the body is in the middle of, over its walking and standing; the renderer plays its clip. */
export interface BodyMoves {
  /**
   * Seconds into the player's dodge roll (ADR-0126); absent outside it. The renderer plays the roll
   * clip from it; the simulation moves her and keeps her crouched (`crouch` 1) through it.
   */
  readonly roll?: number;
  /**
   * The player's sidestep dodge at a raised fist guard (ADR-0125 4b2a), as `roll`: `t` seconds into
   * it and the side of her facing it goes to (1 right, -1 left); absent outside it. The renderer
   * plays the dodge's clip from it; the simulation moves her.
   */
  readonly dodge?: { readonly t: number; readonly side: 1 | -1 };
  /**
   * Whether a fighter has a blow under way (ADR-0125 4b2a): false ends the picture of the one `melee`
   * began, whatever ended it in the simulation. Absent: nobody says, the picture plays to its end.
   */
  readonly blow?: boolean;
}

export interface Transform {
  readonly position: Vec3;
  /** Rotation around Y in radians. */
  readonly yaw: number;
  /** Look pitch in radians (only meaningful for the player). */
  readonly pitch: number;
  /** Horizontal speed in m/s, used by the presentation layer for procedural animation. */
  readonly speed: number;
  /**
   * A street car's own speed in m/s (ADR-0134 point 3, G-1773): the speed it drives at in its own time, without
   * the world's slowing (the scanner, the overdrive, ADR-0010) nor the hurry of the traffic's clock catching up
   * (G-1015), which `speed` (its move over the step's real time) carries. Its rear lamps read their braking from it.
   * A car with physics slowed with the world has it too (G-1863). Absent for everything else, where `speed` is its own.
   */
  readonly ownSpeed?: number;
  /**
   * 0 standing .. 1 fully crouched, eased by the simulation (ADR-0016). Drives the crouch pose
   * and the eye height. Absent means standing.
   */
  readonly crouch?: number;
  /** The dodge roll, the sidestep dodge and the blow under way. */
  readonly moves?: BodyMoves;
  /**
   * 0 from the hip .. 1 aimed (ADR-0019): the player's eased aim down sights, an NPC's 1 while
   * it fights. Absent means 0.
   */
  readonly aim?: number;
  /** Field of view multiplier at full aim for the weapon in hand (the camera zooms by it). */
  readonly aimZoom?: number;
  /** 1 while guarding with a melee weapon. Absent means 0. */
  readonly guard?: number;
  /**
   * In cover (ADR-0129); absent outside it. `amount` 0 out of cover .. 1 in it, eased by the
   * simulation as `crouch` is (rising: the way in, falling: the way out); `lateral` the speed in m/s
   * along the cover, positive to the right looking at it; `low` a low cover (crouched behind it)
   * against a high one (standing, back to the wall). The figure faces away from the cover (`yaw`).
   */
  readonly cover?: { readonly amount: number; readonly lateral: number; readonly low: boolean };
  /**
   * Vertical speed in m/s while airborne (a jump or a fall, ADR-0021); absent on the ground.
   * The rig tucks the legs on the way up, reaches for the ground on the way down and dips
   * on landing.
   */
  readonly air?: number;
  /** Climbing speed in m/s (positive up) while on a ladder (ADR-0021); absent otherwise. */
  readonly climb?: number;
  /**
   * Off a ladder (ADR-0127): `top` the way out over its top onto the roof, `off` the drop from it;
   * `t` seconds since it began. Absent otherwise. The renderer plays the clip from it; the
   * simulation moves her along the clip's hips.
   */
  readonly ladderOut?: { readonly kind: "top" | "off"; readonly t: number };
  /**
   * Knocked out by a takedown (ADR-0065): the body lies still (the renderer's knockout poses,
   * G-449). Absent means conscious.
   */
  readonly unconscious?: boolean;
  /**
   * Dead and left in the simulation as a body (ADR-0119 §4, `downed.dead`), sent with `unconscious`.
   * Standing when it comes, the renderer plays the death fall (ADR-0090) or lays the struck's ragdoll
   * to rest (ADR-0118), then holds the pose for as long as the entity is there; a view made dead
   * lies at once. Only the picture reads it. Absent means alive or knocked out.
   */
  readonly dead?: true;
  /**
   * How badly the character is hurt, 0..1 from its health (ADR-0090 point 14): it limps, runs
   * holding its side and stands bent with the injured clips as far as this. Absent means unhurt.
   * Only the picture reads it.
   */
  readonly hurt?: number;
  /**
   * The phase of a takedown grab (ADR-0075 stage 2), on both the player and the target: `hold`
   * while the grab waits for the choice, `choke` through the knock-out, `kill` through the kill.
   * The renderer plays the grab's clips from it; the events only cue the sound. Absent outside a grab.
   */
  readonly grab?: GrabPhase;
  /** At the wheel of a car (ADR-0097): the camera chases the car. */
  readonly seat?: "driver";
  /**
   * The figure at a car (ADR-0097, the user's clips of 21.11): what it does there and how far into
   * the clip. The renderer lays the clip with the figure's hips at `seat` (the driver's seat in the
   * world) and the car heading `yaw`; absent, the figure stands where its transform is.
   */
  readonly car?: CarPose;
  /**
   * Hit by a car (ADR-0118): the throw's kind and phase, the track of the body's centre, the blows
   * and the rest, for a ragdoll that follows them. `car` keeps the old clip meanwhile (`thrown`, `getup`).
   */
  readonly struck?: StruckPose;
  /**
   * A car's tilt on its springs (ADR-0097 §2a): pitch with the nose down positive, roll with the
   * body over to its right side positive. Absent: level (the street's traffic).
   */
  readonly tilt?: { readonly pitch: number; readonly roll: number };
  /** A car's damage, 0 whole .. 1 a wreck (ADR-0097 §5): it smokes past half. Absent: whole. */
  readonly damage?: number;
  /** How far a car's driver's door is open, 0 shut .. 1 up (ADR-0097, scissor doors of 21.11). Absent: shut. */
  readonly door?: number;
  /** How far the other seat's door (the right) is open, as `door`: a patrol car's crew's (ADR-0116 stage 5b2). Absent: shut. */
  readonly doorRight?: number;
  /**
   * A car's four wheels (ADR-0097 §3), in the simulation's order (front left, front right, rear left,
   * rear right): how far each has rolled, its steer and its spring's travel, for the close-up's wheels.
   * Absent: wheels fixed (the street's traffic).
   */
  readonly wheels?: readonly CarWheelPose[];
  /**
   * A street car's turn signal (ADR-0134 stage 3): which of its indicators flashes. The simulation reads it off the car's
   * way (its next arc at a junction, a pull away from a stop, a pull over for a siren); never saved, it does not change
   * the drive. Only the picture reads it. Absent: none.
   */
  readonly signal?: TurnSignal;
}

/** A turn signal (ADR-0134 stage 3): -1 the left indicators, 0 none, 1 the right. */
export type TurnSignal = -1 | 0 | 1;

/** One wheel of a car as drawn (ADR-0097 §3). */
export interface CarWheelPose {
  /** How far its tread has rolled (m), forward positive, accumulated: the picture turns it by this over its own radius. */
  readonly rolled: number;
  /** Its steer (rad), positive to the left. */
  readonly steer: number;
  /** How far its spring has pushed it up from where it rests on the ground under the standing car (m); negative hanging. */
  readonly lift: number;
}

/**
 * At a car (ADR-0097): `drive` at the wheel, `horn` pressing it, `enter` getting in from the
 * driver's door, `exit` getting out of it; a street car's driver taken out of it (the carjack's
 * other side): `pulled` out of the seat, `thrown` onto the road and `getup` back on the feet, the
 * last two on the ground at `seat` (x, z) with `floor` its height. `t` is seconds into the clip (the simulation plays it at
 * its own pace), `yaw` the car's heading, `seat` the driver's hips in the world and `floor` the
 * ground's height by the door (where she stands outside).
 */
export interface CarPose {
  readonly act: CarAct;
  readonly t: number;
  readonly yaw: number;
  readonly seat: Vec3;
  readonly floor: number;
  /**
   * By the other seat's door (the right): the clip mirrored, `seat` the other seat (a patrol car's
   * crew, ADR-0116 stage 5b2). Absent: the driver's door, on the left.
   */
  readonly side?: "right";
}
export type CarAct = "drive" | "horn" | "enter" | "exit" | "pulled" | "thrown" | "getup";

/**
 * How much the car helps the driver (ADR-0097 §4, the player's setting): `full` steering kept to the
 * tyres' grip at speed, ABS and traction control; `abs` ABS only, the rack's own lock; `off` none.
 */
export type DrivingAssist = "full" | "abs" | "off";
export const DRIVING_ASSISTS: readonly DrivingAssist[] = ["full", "abs", "off"];

/** What a takedown grab is doing (ADR-0075): holding, choking out or killing. */
export type GrabPhase = "hold" | "choke" | "kill";

/** What the presentation layer should build for an entity. Pure data, engine-agnostic. */
export type ViewDescriptor =
  | { readonly kind: "heroine" }
  /**
   * `umbrella: false` leaves a civilian's umbrella at home: indoors (ADR-0041). `cast` names a
   * character of the story and `look` seeds a background character's look (ADR-0076); both only
   * pick the model, `preset` stays the role and the fallback look. `driver`: a street car's
   * driver, drawn from the drivers' pool, short enough for the low sports car every street car wears
   * (ADR-0097, user's decision of 3.12: as in a Countach, the tall do not fit under its roof).
   * `body`: a background character's build when the role asks for one, a woman's or a man's file
   * of the pool, or the children's pool (the metro's anonymous riders, ADR-0117 §6).
   */
  | {
      readonly kind: "npc";
      readonly preset: "fixer" | "civilian" | "ripperdoc";
      readonly umbrella?: boolean;
      readonly cast?: CastKey;
      readonly look?: number;
      readonly driver?: true;
      readonly body?: "woman" | "man" | "child";
    }
  /**
   * A resident of the city (ADR-0041): one of the crowd on the sidewalks, drawn in bulk and
   * cheaply. `look` seeds the silhouette, the clothes and their colours; `umbrella` is false
   * indoors.
   */
  | { readonly kind: "crowd"; readonly look: number; readonly umbrella: boolean }
  /**
   * A vehicle of the street (ADR-0050): a car of the city kit's models, a delivery van or a
   * trolleybus, driving along a road (moving, its transform sent every step) or `parked` at a
   * kerb (static). `tint` seeds the paint. Drawn in bulk; collision is the simulation's.
   */
  | { readonly kind: "vehicle"; readonly model: VehicleModel; readonly tint: number; readonly parked?: true }
  /**
   * Tessen's scout drone over her at the top of the hunt (ADR-0116 stage 7b): drawn with the low
   * patrol's model of the drones, moving (its transform sent every step). No collision.
   */
  | { readonly kind: "drone" }
  /**
   * "corpo": Tessen's security in the docks (ADR-0024); "ganger": Hebi. `enforcer`: sees through
   * disguises (ADR-0033), the HUD marks it with an icon. `cast` and `look` pick the model as an
   * NPC's do (ADR-0076).
   */
  | { readonly kind: "enemy"; readonly preset: "ganger" | "corpo"; readonly enforcer?: boolean; readonly cast?: CastKey; readonly look?: number }
  | {
      readonly kind: "block";
      readonly size: Vec3;
      readonly material: "concrete" | "metal" | "asphalt" | "glass";
      /** A ramp, stairs or a stair railing: the top slopes instead of being flat (ADR-0020). */
      readonly slope?: Slope;
      /**
       * Drawn as a ladder of this many rungs (ADR-0021): two side rails along the block's
       * height and rungs across its wider horizontal side. Not walkable; the ladder is climbed.
       */
      readonly rungs?: number;
      /**
       * Look of a building or a vehicle (ADR-0022): the renderer may draw it from a model kit
       * instead of a plain box. Collision stays the box; without a kit the box is drawn.
       */
      readonly skin?: BlockSkin;
      /**
       * Part of an interior shell or its furniture (ADR-0038): static, under a roof. The renderer
       * may draw such blocks merged per area and without the moon shadow.
       */
      readonly interior?: true;
    }
  /**
   * A building from the map (ADR-0042): the outline in metres relative to the entity's position
   * (counter-clockwise seen from above), extruded from the ground to `height` above
   * `position.y`. The renderer builds the facade from `use` and `levels` (windows per floor,
   * shop fronts, signs); collision is the simulation's business. `name` labels landmarks.
   */
  | {
      readonly kind: "building";
      readonly outline: readonly GroundPoint[];
      readonly height: number;
      readonly levels: number;
      readonly use: BuildingUse;
      /** A pitched or domed roof on top of `height`, in metres; absent means flat. */
      readonly roof?: number;
      /**
       * The roof's shape from the map (OSM `roof:shape`, ADR-0064); absent, the renderer picks
       * one as before (a hipped roof, now and then a dome on a compact landmark).
       */
      readonly roofShape?: RoofShape;
      /**
       * The ridge runs across the outline's long side (OSM `roof:orientation=across`), not along
       * it: a tenement's deep plot with its ridge parallel to the street. Absent: along.
       */
      readonly roofAcross?: true;
      readonly name?: string;
      /** Seed of the facade's variation (colours, signs, lit windows). */
      readonly look: number;
      /**
       * On a slope (ADR-0042): the bottom `plinth` metres of `height` stand below the highest
       * ground under the outline and are drawn as a plinth (podmurówka), not as a floor.
       */
      readonly plinth?: number;
      /** Shop windows and signs on the ground floor (a shop, a café, a bar inside). */
      readonly shopfront?: true;
      /**
       * The real shops, cafés, bars, banks and the rest mapped in or at the building (OSM,
       * ADR-0064 stage 4): each gets a sign over its window on the street wall nearest it.
       */
      readonly venues?: readonly BuildingVenue[];
      /**
       * Openings through the facade into an interior on the ground floor (ADR-0045): `at` is the
       * middle of the opening on a wall of the outline (relative to the position like the
       * outline), `width` along that wall, from `bottom` to `top` metres above `position.y`.
       */
      readonly doorways?: readonly Doorway[];
      /**
       * Street passages through the ground floor (a city gate, ADR-0048): the renderer lines
       * them with walls and a vault, so the inside of the building never shows. The doorways of
       * their mouths come in `doorways` as before.
       */
      readonly passages?: readonly BuildingPassage[];
      /**
       * A building lifted over the street (a covered footbridge, ADR-0048): its walls start
       * `soffit` metres above `position.y` and an underside closes them; `height` counts from
       * `position.y` as usual.
       */
      readonly soffit?: number;
      /**
       * How the shops sign their windows: absent, boards over the windows and blades at the
       * corners (ADR-0044); "bracket", signs hung from wrought-iron brackets (the Old Town, ADR-0048).
       */
      readonly signs?: "bracket";
      /**
       * Lublin 2077's vertical layer over the real building (ADR-0051), absent on landmarks:
       * a superstructure of `rise` metres over `height` (container floors, capsule flats, glass
       * boxes, rooftop gear; the solid grows by as much, upwards only) and how densely
       * cables, ads, pipes and neon hang from the building over the street (`clutter`, 0..1).
       */
      readonly vertical?: BuildingVertical;
    }
  /** The ground of a chunk (ADR-0042): a height grid the renderer turns into one mesh. */
  /**
   * `open`: the sides that are the edge of the map data (no chunk of the city beyond them); the
   * renderer runs the ground on from them to the horizon instead of ending in a slab.
   */
  | { readonly kind: "terrain"; readonly grid: TerrainGrid; readonly open?: TerrainOpenSides }
  /**
   * A paved or green area laid on the terrain (ADR-0042): roads, sidewalks, squares, cobbles,
   * lawns, the river. Points are world x and z relative to the entity's position; the
   * renderer drapes them on the terrain of the same chunk.
   */
  | {
      readonly kind: "ground";
      readonly surface: GroundSurface;
      readonly outline: readonly GroundPoint[];
      /**
       * On a bridge (ADR-0053): the deck's axis from abutment to abutment, world points with the
       * deck's height there. The renderer lays the piece, and whatever is painted on it, at the
       * deck's height (straight between the two, level across) instead of on the terrain.
       */
      readonly deck?: { readonly a: Vec3; readonly b: Vec3 };
      /** A zebra's piece cut by its chunk's edge: the whole band it was cut from, for the stripes to line up across chunks (G-958). */
      readonly zebra?: readonly GroundPoint[];
    }
  /**
   * The street furniture of a chunk (ADR-0047): lamps, benches, trees, bollards and the rest,
   * drawn instanced per kind. Positions are relative to the entity's position.
   */
  | { readonly kind: "street-props"; readonly items: readonly StreetPropItem[] }
  /**
   * One line of a carriageway's road markings (ADR-0052): a centre or lane line, an edge, a stop
   * line, a cycle or bus lane. Points are world x and z relative to the entity's position, along
   * the line; the renderer paints it on the road in its own dashes and colours.
   */
  | { readonly kind: "road-marking"; readonly marking: RoadMarkingKind; readonly line: readonly GroundPoint[] }
  | {
      readonly kind: "neon";
      readonly size: Vec3;
      readonly color: string;
      readonly label?: string;
      /**
       * The way the sign faces (ADR-0045). Absent: a sign thin along X faces west when it stands
       * at x > 0 and east otherwise (the old streets ran along x = 0), any other faces south.
       */
      readonly facing?: BlockFront;
    }
  /** A street lamp; its arm reaches towards `facing` (absent: west at x > 0, east otherwise). */
  | { readonly kind: "lamp"; readonly color: string; readonly facing?: BlockFront }
  /**
   * Open water (ADR-0024): a dark plane at the block's top, with mist over it. Not walkable and
   * never solid; the edge it lies beyond is railed off.
   */
  | { readonly kind: "water"; readonly size: Vec3 }
  /**
   * A bag dropped by a defeated enemy (ADR-0015). `best` is the rarest item inside, for the neon strip.
   * "takeaway": the small takeaway bag a dead enemy's loot is left in when its body is cleared away
   * before it was searched (ADR-0119 §5, E3 part 4), Blender's model.
   */
  | { readonly kind: "loot"; readonly style: "bag" | "takeaway"; readonly best: Rarity | null }
  /**
   * The weapon a dead enemy let fall, lying beside its body to be picked up (ADR-0119 E3, the user
   * 13.12): `look` the model, `holder` the body whose hand it left (its fall from that hand, when
   * the body is drawn); without one it lies there at once. Laid along the transform's yaw.
   */
  | { readonly kind: "loot"; readonly style: "weapon"; readonly look: WeaponLook; readonly best: Rarity | null; readonly holder?: EntityId };

/**
 * The vehicles' bodies: the street's (ADR-0050), five cars of the city kit (ADR-0022) and the procedural
 * trolleybus, the bodies of the looks whose real car fits none of those (`datsun`, the user's decision of
 * 4.12: the Datsun 240K GT, 1.63 m wide against the sedan's 1.82 m; ADR-0058), Tessen's patrol car on
 * repulsors (`tessen-hover`, ADR-0116), which the police put on the road, never the traffic's draw, and the civilian
 * hovercar (`cyber-hover`, ADR-0116 stage 7a), a rare share of the traffic's cars (`trafficBodyOf`).
 */
export type VehicleModel = "sedan" | "hatchback" | "taxi" | "van" | "delivery" | "trolleybus" | "datsun" | "tessen-hover" | "cyber-hover";

/**
 * The street's bodies, the ones a save's cars may carry (ADR-0097 v52; `datsun` from 4.12, a value more, no
 * field: a save of before reads as it did). The patrol car joins them with its look and its taking (ADR-0116
 * stages 2-3, save v55); till then it has no look and no place in a save. Neither it nor the civilian hovercar
 * (`cyber-hover`, a share of the traffic's draw, not a draw of its own) is in the list; a save takes both.
 */
export const VEHICLE_MODELS: readonly VehicleModel[] = ["sedan", "hatchback", "taxi", "van", "delivery", "trolleybus", "datsun"];

/** Footprint and height of each vehicle model in metres (x across, z along, front +z), shared by collision and drawing. */
export const VEHICLE_SIZE: Readonly<Record<VehicleModel, { readonly width: number; readonly length: number; readonly height: number }>> = {
  sedan: { width: 1.82, length: 4.5, height: 1.45 },
  hatchback: { width: 1.75, length: 4.1, height: 1.4 },
  taxi: { width: 1.82, length: 4.6, height: 1.6 },
  van: { width: 1.95, length: 5.0, height: 1.95 },
  delivery: { width: 2.05, length: 5.8, height: 2.45 },
  trolleybus: { width: 2.55, length: 12, height: 3.4 },
  // The Datsun 240K GT, a Skyline C110 hardtop "Kenmeri": 4.46 x 1.63 x 1.375 m (ADR-0058); its look as wide as its
  // collision, not stretched to the sedan's 1.82 m (the user's decision of 4.12).
  datsun: { width: 1.63, length: 4.46, height: 1.375 },
  // Karol Miklas's Merc Hovercar at 4.60 m (ADR-0116 §1): 2.24 m wide over its pods, its roof 1.88 m over the
  // road at the hover of 0.6 m (the collision's width the drawing's, as for the Datsun).
  "tessen-hover": { width: 2.24, length: 4.6, height: 1.88 },
  // Karol Miklas's Cyberpunk Hovercar at 4.70 m (ADR-0116 stage 7a, `tools/city_vehicle_cyber.py`): 2.14 m wide, its
  // fin 2.13 m over the road at the hover of 0.35 m.
  "cyber-hover": { width: 2.14, length: 4.7, height: 2.13 },
};

/** An opening through a map building's facade (ADR-0045). */
export interface Doorway {
  readonly at: GroundPoint;
  readonly width: number;
  readonly bottom: number;
  readonly top: number;
}

/**
 * A passage through a building (ADR-0048), relative to the building's position like its outline:
 * the line `from`..`to` (it may end inside the building, at a back wall), `width` across, the
 * floor at either end (`floor`), straight walls up to `spring` and a barrel vault from there up
 * to `crown`. Heights in metres above `position.y`.
 */
export interface BuildingPassage {
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  readonly width: number;
  readonly floor: readonly [number, number];
  readonly spring: number;
  readonly crown: number;
}

/**
 * The fictional vertical layer of Lublin 2077 over a real building (ADR-0051): `rise` metres of
 * superstructure over its height (0 for none, multiples of a 3 m storey) and the density of the
 * layer over the street hanging from it (`clutter`, 0 none .. 1 the densest canyon).
 */
export interface BuildingVertical {
  readonly rise: number;
  readonly clutter: number;
  /**
   * Landmarks under 5 m from the outline that the superstructure would rise over (G-050): their
   * outlines (x, z relative to the entity's position) and tops (y relative to it). The renderer
   * keeps every tier rising over a landmark's top at least 5 m off its outline and drops the
   * tiers that no longer fit.
   */
  readonly landmarks?: readonly { readonly outline: readonly GroundPoint[]; readonly top: number }[];
  /**
   * The shop districts of the 2077 layer (Lubartowska and Podzamcze, Nabrzeże; ADR-0096 rule 6):
   * the venues' ground floors get the fronts of the Asian Shop Pack under their boards. The Old
   * Town and Krakowskie Przedmieście keep their own.
   */
  readonly shopfronts?: true;
}

/**
 * A venue on a building's ground floor (ADR-0064 stage 4). `at` is where the map has it,
 * relative to the building's position like the outline (inside it or a few metres off a wall).
 * `name` is Lublin 2077's name for the sign, data from the importer's `venue-names` table and
 * never the real one (ADR-0058), in `SIGN_GLYPHS`; `color` is the sign's neon, `#rrggbb` from the
 * kit's neon palette (ADR-0022).
 */
export interface BuildingVenue {
  readonly at: GroundPoint;
  readonly kind: VenueKind;
  readonly name: string;
  readonly color: string;
}

/**
 * A roof's shape (OSM `roof:shape`, ADR-0064): `gabled` two slopes and gable walls,
 * `half-hipped` gables with their tops hipped, `mansard` a steep lower and a shallow upper slope
 * on every side, `hipped` four slopes, `pyramidal` slopes to one apex, `skillion` one slope,
 * `dome` and `onion` a dome or an onion helmet, `flat` no pitch.
 */
export type RoofShape = "gabled" | "half-hipped" | "mansard" | "hipped" | "pyramidal" | "skillion" | "dome" | "onion" | "flat";

/** What a skinned block stands for (ADR-0022). */
export type BlockStyle =
  /** Ground-floor shops under flats. */
  | "shop"
  /** A bar or a club: a lit storefront with its own neon. */
  | "bar"
  /** Plain flats. */
  | "tenement"
  /** A high-rise with glass or office floors. */
  | "tower"
  | "van"
  | "car"
  /** A burnt-out car. */
  | "wreck"
  | "dumpster";

/** The side of a block that faces the street (a vehicle's bonnet), as the world axis it points along. */
export type BlockFront = "x+" | "x-" | "z+" | "z-";

export interface BlockSkin {
  readonly style: BlockStyle;
  readonly front: BlockFront;
  /**
   * Distance from the front to the facade across the street, metres. When set, the renderer
   * may hang cables and signs over the street.
   */
  readonly street?: number;
  /** False where the content hangs its own neon on the facade: no generic shop signs then. */
  readonly signs?: boolean;
}

/**
 * Sloped top of a block (ADR-0020): it rises linearly along `axis` towards `dir`, from
 * `low` above the block's bottom at the low end to the full height at the high end.
 * `steps` > 0 draws it as that many stairs; the walkable surface is still the ramp.
 */
export interface Slope {
  readonly axis: "x" | "z";
  readonly dir: 1 | -1;
  readonly low: number;
  readonly steps?: number;
}

/** Why a view goes away: killed or otherwise removed from the world, or streamed out with its chunk. */
export type DespawnReason = "removed" | "unloaded";

/** Short-lived presentation effects triggered by domain events. */
export type EffectDescriptor =
  | { readonly kind: "muzzle-flash"; readonly shooterId: EntityId; readonly from: Vec3; readonly to: Vec3 }
  | { readonly kind: "hit-spark"; readonly at: Vec3; readonly critical: boolean }
  | { readonly kind: "memory-glitch" }
  | { readonly kind: "overdrive"; readonly active: boolean }
  | { readonly kind: "heal" }
  /**
   * The red-blue glow at the frame's edges for a heat of `level` 0..3; `searching` while the hunters have lost the
   * player. Not short-lived: the latest one holds until the next or a `clear`, after which the app sends it again.
   */
  | { readonly kind: "heat"; readonly level: number; readonly searching: boolean }
  /**
   * The entity was hit: short recoil of the body. `at` is where the hit landed and `head` whether
   * it was the head: a fall that follows goes the way the hit came (ADR-0090).
   */
  | { readonly kind: "flinch"; readonly entityId: EntityId; readonly at?: Vec3; readonly head?: boolean }
  /**
   * The entity holstered its weapon or started drawing it. `instant`: the state of a character
   * brought in (a load, off the metro; G-1324), taken at once instead of animated.
   */
  | { readonly kind: "weapon"; readonly entityId: EntityId; readonly drawn: boolean; readonly slot?: WeaponSlot; readonly instant?: boolean }
  /** The entity speaks a line: its mouth moves for about `seconds` (0 stops it). */
  | { readonly kind: "talk"; readonly entityId: EntityId; readonly seconds: number }
  /** The entity started reloading; the animation should last `duration` seconds. */
  | { readonly kind: "reload"; readonly entityId: EntityId; readonly duration: number; readonly perRound?: boolean }
  /** A melee swing (ADR-0019): `strike` of the combo, or the `move` outside it (ADR-0125 4b2a), landing after `windup`, then `recovery`. */
  | { readonly kind: "melee"; readonly entityId: EntityId; readonly strike: number; readonly windup: number; readonly recovery: number; readonly move?: MeleeMove }
  /**
   * A sniper's laser (ADR-0024) from the shooter's eye to the target's chest for `duration`
   * seconds, with a glint at the scope; 0 turns it off.
   */
  | { readonly kind: "laser"; readonly shooterId: EntityId; readonly targetId: EntityId; readonly duration: number }
  /** Knocked off balance for `duration` seconds. */
  | { readonly kind: "stagger"; readonly entityId: EntityId; readonly duration: number }
  /** The entity's guard took a blow at `at`; `parried` for a perfect block. */
  | { readonly kind: "block"; readonly entityId: EntityId; readonly parried: boolean; readonly at: Vec3 }
  /**
   * Time of day changed (ADR-0017). `daylight` is 0 at night and 1 by day; `hour` is the
   * fractional hour 0–24, for presentation that wants more than the light level. Not
   * short-lived: the latest one holds until the next.
   */
  | { readonly kind: "time-of-day"; readonly daylight: number; readonly hour: number }
  /**
   * A facility's alarm is up or down (ADR-0082): W-3's lockdown turns the line's beacons red.
   * Not short-lived: the latest one holds until the next.
   */
  | { readonly kind: "alarm-light"; readonly active: boolean }
  /** What W-3's station screens show (ADR-0082 stage 3), held like `alarm-light`. */
  | { readonly kind: "line-screens"; readonly state: LineScreens }
  /** A blast at `at` (ADR-0082 stage 3c): a flash, a fireball, smoke and debris about `radius` metres round it. */
  | { readonly kind: "explosion"; readonly at: Vec3; readonly radius: number }
  /** W-3's stations wrecked for good (ADR-0082 stage 3c), from their flags; held like `alarm-light`. */
  | { readonly kind: "line-wrecks"; readonly stations: readonly W3StationId[] }
  /**
   * Whether the hologram of St Michael's over the fara's foundations is on (ADR-0108, "Wierni
   * hologramu": dark for good once its scan is sold or its projector handed over), and whether
   * Kagami's ad stands in its place (the scan sold), and whether the vigil's candles burn (kept).
   * Held like `alarm-light`: the latest one holds until the next.
   */
  | { readonly kind: "fara-holo"; readonly lit: boolean; readonly kagami: boolean; readonly vigil: boolean };

/**
 * W-3's line screens by the job (ADR-0082): the line's own read-out, the calibration being
 * rewritten during the upload, the virus in for good.
 */
export type LineScreens = "idle" | "upload" | "infected";

/**
 * What a character wears and carries (ADR-0015): weapons per slot (the active one in hand,
 * the others stowed), garments per slot and visible implants. Built by `appearanceOf` in core.
 */
export interface AppearanceDescriptor {
  readonly weapons: {
    readonly primary: WeaponLook | null;
    readonly secondary: WeaponLook | null;
    readonly melee: WeaponLook | null;
    readonly active: WeaponSlot;
  };
  readonly garments: Readonly<Partial<Record<GarmentSlot, GarmentLook>>>;
  readonly implants: readonly ("optics" | "arms")[];
}

export type AudioCue =
  | "shot"
  // The player's shot per weapon kind; "shot" stays the pistol's (recorded sounds, 14.11).
  | "shot-revolver"
  | "shot-smg"
  | "shot-shotgun"
  | "shot-rifle"
  | "enemy-shot"
  | "enemy-shot-shotgun"
  | "enemy-shot-rifle"
  | "hit"
  | "critical"
  | "hurt"
  | "kill"
  | "ui-select"
  | "quest-update"
  | "memory"
  | "save"
  | "purchase"
  | "denied"
  | "heal"
  | "overdrive"
  // Weapons, loot and trade (ADR-0015, E12).
  | "reload"
  // One round into a tube (shotgun, per-round reload): a short click, not the full magazine change.
  | "reload-round"
  // The shotgun's slide racked once its run of rounds is in (ADR-0091 user notes of 18.11).
  | "shotgun-pump"
  // A melee blow landing: the knock under the hit's punch (user notes of 18.11).
  | "impact-melee"
  // ... of a bare fist or a kick: on a body, not a blade's chop.
  | "impact-fist"
  | "weapon-switch"
  // A weapon drawn, switched to or out of its holster (user notes of 21.11): one per kind, its own handling.
  | "draw-pistol"
  | "draw-revolver"
  | "draw-smg"
  | "draw-shotgun"
  | "draw-rifle"
  | "draw-baton"
  | "draw-blade"
  // A weapon put away: into the holster or the sheath.
  | "holster"
  | "loot-pickup"
  | "sell"
  | "repair"
  // Melee (ADR-0019).
  | "swing"
  | "swing-fist"
  | "block"
  | "block-fist"
  | "parry"
  // Jumps, landings and ladders (ADR-0021).
  | "jump"
  | "land"
  | "land-hard"
  // A car's horn at the player in its way (ADR-0050).
  | "horn"
  // The car she drives (ADR-0097): its door opened and shut, its engine stopped as she gets out.
  | "car-door-open"
  | "car-door-close"
  | "engine-stop"
  // Her car hitting something (ADR-0097 §3, recorded since 22.11): a tap at a crawl, a bump, a crash, a heavy crash with glass.
  | "car-tap"
  | "car-bump"
  | "car-crash"
  | "car-crash-heavy"
  // Her car's gearbox changing gear, and its parking sensor beeping as she backs towards something (22.11).
  | "car-shift"
  | "car-sensor"
  // A parked car's window smashed as she breaks into it (ADR-0097 §3).
  | "car-glass"
  // W-3 (ADR-0082 stage 3c): the charges going off, the klaxon of an alarm raised, one wail of its siren.
  | "explosion"
  | "alarm"
  | "alarm-siren"
  // W-3 (ADR-0082 stage 4): a charge clamped onto a station and armed, the virus in the core.
  | "charge-plant"
  | "upload-done";
