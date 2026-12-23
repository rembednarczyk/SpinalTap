import { DEFAULT_LOCALE, type DomainText, type ItemCategory, type PrepareStage, type ItemDefId, type ItemIconKey, type ItemRef, type Locale, type MicroEventKind, type Rarity, type WeaponSlot, degToRad, verticalFov } from "@seki/core";
import type { ColorblindMode, DamageNumbersMode } from "./hud-vm";
import type { MapAreaVm, MapLabelVm, MapPlaceVm, MapPolygon } from "./map-vm";
import type { RadioStationId } from "./wave2-vm";
import type { MapMetroVm } from "./metro-vm";

// View models of the UI store: what the areas of `UiState` hold (ADR-0031).

/** `loading`: the start of a game, while the renderer prepares it (ADR-0057). */
export type Screen = "title" | "loading" | "playing" | "paused" | "dead";

/** A stage of the loading screen: the map's tiles round the start (ADR-0115 B3c6d3), then the renderer's (ADR-0057). */
export type LoadingStage = "tiles" | PrepareStage;

/** The loading screen's bar (ADR-0057): the share done, 0..1, and the stage under way. */
export interface LoadingVm {
  readonly progress: number;
  readonly stage: LoadingStage | null;
  /**
   * The start failed: the screen offers to try again and the way to the title. The map's tiles that did not load are
   * named (ADR-0115 B3c6d3); empty when something else stopped it (G-1988).
   */
  readonly failed?: readonly string[];
}

export const NO_LOADING: LoadingVm = { progress: 0, stage: null };

export interface DialogueLineVm {
  readonly speaker: string | null;
  readonly text: string;
}

/** Kind of a dialogue option (ADR-0039); the same set as the narrative's `DialogueTone`. */
export type DialogueToneVm = "main" | "optional" | "leave" | "aggressive" | "persuade" | "hack" | "lifepath";

export interface DialogueChoiceVm {
  readonly index: number;
  readonly text: string;
  /** `optional` when missing. */
  readonly tone?: DialogueToneVm;
}

export interface DialogueVm {
  /** The lines of the last step, under the wheel. */
  readonly lines: readonly DialogueLineVm[];
  readonly choices: readonly DialogueChoiceVm[];
  readonly ended: boolean;
  /** Earlier lines of this conversation, oldest first, for the scrollable log. */
  readonly history?: readonly DialogueLineVm[];
  /**
   * Lines of the step out so far, the one being said included (ADR-0124): they come one at a time.
   * Without it the whole step is out at once.
   */
  readonly spoken?: number;
  /** A line is still being said: the options wait till the step is done (ADR-0124). */
  readonly speaking?: boolean;
}

export interface AbilityVm {
  /** Catalog key of the ability's name (ADR-0056). */
  readonly name: string;
  /** Seconds left while active, 0 otherwise. */
  readonly activeTime: number;
  readonly cooldown: number;
  readonly cooldownTotal: number;
}

export interface Toast {
  readonly id: number;
  /** `side-quest`: a side quest just taken (ADR-0108, stage 1), told apart from the main thread's steps. */
  readonly kind: "quest" | "side-quest" | "memory" | "money" | "reputation" | "system" | "cyberware" | "heat" | "radio";
  /**
   * A catalog key with its parameters or a text as it is (ADR-0056); a key is translated when
   * shown, so a toast up during a language switch reads the new language (G-466).
   */
  readonly title: DomainText;
  readonly text: DomainText;
  /** Outlives ordinary toasts when too many come at once (a level up, a failed load). */
  readonly keep?: boolean;
  /** How many identical toasts this one stands for while on screen (G-281); one when absent. */
  readonly count?: number;
}

export interface JournalStepVm {
  readonly objective: string;
  readonly done: boolean;
}

export interface JournalQuestVm {
  readonly id: string;
  readonly title: string;
  readonly kind: "main" | "side" | "contract";
  readonly status: "active" | "completed";
  /** Steps reached so far, in order; the current one is the last with `done: false`. */
  readonly steps: readonly JournalStepVm[];
  /** The HUD follows this entry now. */
  readonly tracked?: boolean;
  /** The player chose it (as opposed to the game picking it). */
  readonly pinned?: boolean;
}

export interface JournalMemoryVm {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

export interface JournalVm {
  readonly quests: readonly JournalQuestVm[];
  readonly memories: readonly JournalMemoryVm[];
}

export const EMPTY_JOURNAL: JournalVm = { quests: [], memories: [] };

/** Axis-aligned footprint on the ground plane, in metres (x east, z north). */
export interface MapRectVm {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
}

/** Where the levels meet (ADR-0021): a flight of stairs, a lift or a ladder. */
export type MapLinkKind = "stairs" | "lift" | "ladder";

export interface MapLinkVm {
  readonly kind: MapLinkKind;
  readonly x: number;
  readonly z: number;
}

/** Static district geometry for the minimap and the map tab. Sent once at startup. */
export interface MapVm {
  readonly bounds: MapRectVm;
  /** The chunks of the city (ADR-0045): the ground under everything else. */
  readonly ground?: readonly MapRectVm[];
  /** Lublin's surfaces: roads, pavements and squares, green, water, rails. */
  readonly areas?: readonly MapAreaVm[];
  /** Lublin's building outlines. */
  readonly buildings?: readonly MapPolygon[];
  /** Street names, districts, landmarks and metro stations. */
  readonly labels?: readonly MapLabelVm[];
  /** The districts, for the map tab's jumps. */
  readonly places?: readonly MapPlaceVm[];
  readonly blocks: readonly MapRectVm[];
  readonly streets: readonly MapRectVm[];
  /** Walkable floors above the street (decks, walkways, balconies); lit while the player is up there. */
  readonly decks?: readonly MapRectVm[];
  readonly links?: readonly MapLinkVm[];
  /** Open water (the docks, ADR-0024), under everything else. */
  readonly water?: readonly MapRectVm[];
  /** The metro line as a layer (ADR-0071): tunnel, stations, entrances, possible stations. */
  readonly metro?: MapMetroVm;
}

/** "enforcer": someone who sees through the player's disguise (ADR-0032); "quest": whom the shown step of a quest sends the player to. */
export type MapMarkerKind = "fixer" | "ripperdoc" | "vendor" | "target" | "enforcer" | "quest";

export interface MapMarkerVm {
  readonly id: string;
  readonly kind: MapMarkerKind;
  readonly x: number;
  readonly z: number;
  /** A target shown as an area around (x, z) instead of a point, metres (ADR-0035). */
  readonly radius?: number;
}

/** A point of the map the player set (the GPS waypoint, ADR-0106), world metres. */
export interface MapWaypointVm {
  readonly x: number;
  readonly z: number;
}

/** What the GPS route leads to (ADR-0106): the player's own waypoint, the shown quest step's character, a contract's target area. */
export type MapRouteGoal = "waypoint" | "quest" | "target";

/**
 * The metro ride of a GPS route between two islands of the map (ADR-0106 stage 2): the route's `points` end at the
 * station to take it from, and `then` walks on from the station to get off at. Station names are Lublin's (ADR-0056).
 */
export interface MapRouteMetroVm {
  readonly from: string;
  readonly to: string;
  /** Flat `[x0, z0, x1, z1, …]`, world metres, from the station got off at to the goal. */
  readonly then: readonly number[];
}

/** The GPS route on the minimap and the map tab (ADR-0106): from the player to the goal on foot. */
export interface MapRouteVm {
  /** Flat `[x0, z0, x1, z1, …]`, world metres, the player's end first. */
  readonly points: readonly number[];
  /** Metres left to walk, rounded to 10 m (with a metro ride: both walks). */
  readonly length: number;
  readonly to: MapRouteGoal;
  /** The metro ride on the way, when the goal is on another island (stage 2). */
  readonly metro?: MapRouteMetroVm;
}

/**
 * A crime of the street's board on the map (ADR-0091 stage 6), like the NCPD's blue icons in
 * Cyberpunk 2077: on the city map everywhere from the board's start, its kind and pay only within
 * `near` (300 m); on the minimap only near or followed.
 */
export interface CrimeMarkerVm {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** The crime's kind (`crime.kind.*`). */
  readonly kind: MicroEventKind;
  /** Within 300 m of the player: kind and pay shown. */
  readonly near: boolean;
  /** What foiling it pays now (zł), null when not near. */
  readonly reward: number | null;
  /** The one crime the player follows. */
  readonly tracked: boolean;
}

/**
 * The floor plan of the storey the player stands on (ADR-0100), as the floor layers of maps in
 * Hitman or Cyberpunk 2077: its rooms drawn over the dimmed street, its name and level instead of
 * the height. The same object while she stays on the storey.
 */
export interface MapFloorVm {
  /** Catalog key of the interior's name (`interior.*`, ADR-0056). */
  readonly name: string;
  /** The storey's number from the plan (P-2 is -2, the gallery's P3 is 3); absent where the plan numbers none. */
  readonly level?: number;
  /** Whole metres under the street, for a floor without a number that lies under it (a metro platform). */
  readonly depth?: number;
  /** The storey's rooms. */
  readonly rooms: readonly MapRectVm[];
}

export interface MapPlayerVm {
  readonly x: number;
  readonly z: number;
  /** Radians; 0 looks north (+z), PI/2 east (+x). */
  readonly yaw: number;
  /** Height above the street in whole metres while the player is up on a level (ADR-0021); absent on the street and indoors. */
  readonly level?: number;
  /** The storey of the interior she stands in (ADR-0100); absent outdoors. */
  readonly floor?: MapFloorVm;
  /** Moving: the minimap looks ahead, with the arrow in the lower third (ADR-0035). */
  readonly moving?: boolean;
}

export interface WeaponSlotVm {
  readonly slot: WeaponSlot;
  /** Key and touch number of the slot. */
  readonly key: 1 | 2 | 3;
  /** Catalog key of the weapon's name (ADR-0056), null when the slot is empty. */
  readonly name: string | null;
  readonly rarity: Rarity | null;
  /** The weapon's icon (ADR-0073 stage 2), null when the slot is empty. */
  readonly icon: ItemIconKey | null;
}

/** HUD weapon strip: the three slots and the active weapon's rounds. */
export interface WeaponStripVm {
  readonly slots: readonly WeaponSlotVm[];
  readonly active: WeaponSlot;
  /** Rounds in the magazine; null for melee or an empty hand. */
  readonly loaded: number | null;
  readonly magazine: number | null;
  /** Matching rounds in the pouch; null when the weapon takes none. */
  readonly reserve: number | null;
  /** Catalog key of the round's name. */
  readonly ammoName: string | null;
  readonly reloading: boolean;
  readonly holstered: boolean;
}

export interface LootLineVm {
  /** Index in the container, for `takeLoot`. */
  readonly index: number;
  readonly kind: "eddies" | "ammo" | "stack" | "item";
  /** Catalog key of the name; for ammo the round's, which the panel puts in "9mm ammo". */
  readonly label: string;
  readonly qty: number;
  readonly rarity: Rarity | null;
}

/** The bag being searched. */
export interface LootVm {
  readonly key: string;
  /**
   * Whose bag: the player's own drop or an enemy's, or the loot in a dead enemy's body (ADR-0119
   * E3), which the panel can pick up; the panel names it in the player's language.
   */
  readonly owner: "own" | "ganger" | "body";
  readonly lines: readonly LootLineVm[];
}

/** A piece the player carries, as a shop counter shows it. Prices are quoted with the core functions. */
export interface TradeItemVm {
  /** Uid of an instance or id of a stack. */
  readonly key: string;
  readonly ref: ItemRef;
  readonly defId: ItemDefId;
  /** Catalog key of the name (ADR-0056); the counter writes it in the player's language. */
  readonly name: string;
  readonly category: ItemCategory;
  /** Null for stacks. */
  readonly rarity: Rarity | null;
  /** Item level of a weapon, garment or cyberdeck (ADR-0059); absent on stacks, mods and other implants. */
  readonly level?: number;
  readonly qty: number;
  /** Garments only. */
  readonly condition: number | null;
  /** Equipped, mounted or carrying mods: it cannot be sold until it is taken off. */
  readonly inUse: boolean;
}

/** What the open shop needs to know about the bag. */
export interface TradeVm {
  readonly items: readonly TradeItemVm[];
  readonly capacity: number;
  readonly freeCells: number;
  readonly weaponParts: number;
}

export const EMPTY_TRADE: TradeVm = { items: [], capacity: 24, freeCells: 24, weaponParts: 0 };

/** Tabs of the character screen (plan §7): I, Tab, J, M and K (Progress, ADR-0059) open it on theirs. */
export type CharacterTab = "inventory" | "sheet" | "progress" | "journal" | "map";

/** Numbers of the stats panel, worked out by the app from the domain and the player. */
export interface CharacterStatsVm {
  readonly hp: number;
  readonly maxHp: number;
  /** Armor per hit zone, implants and clothes together. */
  readonly armor: Readonly<Record<"head" | "torso" | "arm" | "leg", number>>;
  /** 0..1. */
  readonly critChance: number;
  readonly critMultiplier: number;
  /** Aim cone of the active weapon standing still, in degrees; null for melee or an empty hand. */
  readonly spread: number | null;
  /** Walk speed in m/s. */
  readonly moveSpeed: number;
}

export type GraphicsQuality = "high" | "medium" | "low";

/** The characters' textures: as they are, or compressed in the graphics card, the same look in a quarter of the memory (ADR-0076). */
export type CharacterTextures = "standard" | "light";

/** The aim button held down, or pressed once to aim and again to stop (ADR-0019). */
export type AimMode = "hold" | "toggle";

/** The shoulder the TPP camera looks over (G-275). */
export type CameraShoulder = "right" | "left";

/** The touch fire button aims down sights while held, or only fires (ADR-0072). */
export type TouchFireMode = "aims" | "separate";

/** Response of the gamepad's look stick (ADR-0072): classic by default, linear as before. */
export type PadCurveMode = "linear" | "classic" | "precise";

/** Ranges of the gamepad settings (ADR-0072); the engine holds the same dead zone range. */
export const PAD_SENSITIVITY_RANGE: readonly [number, number] = [0.2, 3];
export const PAD_DEADZONE_SETTING_RANGE: readonly [number, number] = [0.05, 0.3];
/** Aim assist for touch and pad look, never the mouse (ADR-0072): only on enemies fighting the player. */
export type AimAssistMode = "off" | "light" | "standard";
/** The car's driving assists (ADR-0097 §4), the simulation's `DrivingAssist`. */
export type DrivingAssistMode = "full" | "abs" | "off";

/** What the characters and the picture take of the graphics card. */
export interface GraphicsSettingsVm {
  readonly quality: GraphicsQuality;
  /** Read when the models load, so a change waits for a reload, as the quality's does. */
  readonly characterTextures: CharacterTextures;
  /** Contact shade under objects where the quality has it (High); false switches it off at once. */
  readonly contactShade: boolean;
  /** Bloom of signs and lamps where the quality has it (High); false switches it off at once. */
  readonly bloom: boolean;
  /** Share of the full render resolution on every quality, `RENDER_RESOLUTION_SETTING_RANGE`; applies at once. */
  readonly renderResolution: number;
}

export interface SettingsVm extends GraphicsSettingsVm {
  readonly aimMode: AimMode;
  /** Crouch key: held, or pressed once to crouch and again to stand (PC default). */
  readonly crouchMode: AimMode;
  /** Sprint key: held (default), or pressed once to run until stopping. */
  readonly sprintMode: AimMode;
  /** A sprint press stands her up from a toggled crouch (29.11); off: in a crouch the sprint key does nothing. */
  readonly sprintLiftsCrouch: boolean;
  /** TPP camera over the right (default) or the left shoulder; a key swaps it in play. */
  readonly shoulder: CameraShoulder;
  /** Look speed multiplier, 1 = default. */
  readonly mouseSensitivity: number;
  /** Extra look speed multiplier while aiming down sights (on top of the zoom's own slowdown). */
  readonly adsSensitivity: number;
  /** Mouse up looks down. */
  readonly invertY: boolean;
  readonly touchSensitivity: number;
  /**
   * Touch fire button (ADR-0072): "aims" (default) fires from the sights with one thumb; with a
   * melee weapon it only strikes. "separate" only fires, and the aim button aims on its own.
   */
  readonly touchFire: TouchFireMode;
  /** Gamepad look speed multiplier (ADR-0072), its own instead of the mouse's or the touch one. */
  readonly padSensitivity: number;
  /** Inner radial dead zone of both sticks, as a share of full deflection (`PAD_DEADZONE_SETTING_RANGE`). */
  readonly padDeadzone: number;
  /** How the right stick's travel maps to look speed (ADR-0072). */
  readonly padCurve: PadCurveMode;
  /** Aim assist on touch (and pad) look: a slowdown over an enemy in combat and a pull on raising the sights. */
  readonly aimAssist: AimAssistMode;
  /** How much the car helps her drive (ADR-0097 §4): steering kept to the grip, ABS and traction control; ABS only; none. */
  readonly drivingAssist: DrivingAssistMode;
  /**
   * Horizontal field of view from the hip, degrees (ADR-0049): the same width of the street on
   * any screen; the camera works out the vertical angle for the screen's proportions.
   */
  readonly horizontalFov: number;
  /** Master volume 0..1. */
  readonly volume: number;
  /** Volumes of the mix buses 0..1 (ADR-0060 stage 1): music, effects, the city around, spoken lines, the radio. */
  readonly musicVolume: number;
  readonly sfxVolume: number;
  readonly ambienceVolume: number;
  readonly dialogueVolume: number;
  readonly radioVolume: number;
  /** Key bindings that differ from the defaults: action id -> codes. */
  readonly bindings: Readonly<Record<string, readonly string[]>>;
  /** First-run hints (controls, interactions) shown while playing. */
  readonly hints: boolean;
  /** Autosave to its own slot after quest steps, contracts, every few minutes and when the page hides. */
  readonly autosave: boolean;
  /** Health and ammo stay on screen outside combat too. */
  readonly hudAlwaysShow: boolean;
  /** Damage numbers over the crosshair: none, one per hit, or a running total per target. */
  readonly damageNumbers: DamageNumbersMode;
  // Accessibility (ADR-0028).
  /** HUD size multiplier, 1 = default. */
  readonly hudScale: number;
  /** Subtitle size on its own, on top of the HUD scale (`SUBTITLE_SCALE_RANGE`). */
  readonly subtitleScale: number;
  /** Pace of the lines of a conversation (`LINE_PACE_RANGE`, ADR-0124 E3): a line takes its time divided by it. */
  readonly linePace: number;
  /** A line moves on by itself after its time; off, it waits for Next (ADR-0124 E3). */
  readonly lineAutoAdvance: boolean;
  /** An opaque box behind subtitles instead of the translucent one. */
  readonly subtitleBackground: boolean;
  /** A legible font (Atkinson Hyperlegible) instead of the narrow display one. */
  readonly legibleFont: boolean;
  /** No aberration, glitch or blinking; the engine reads it too. */
  readonly reduceFlashes: boolean;
  /** A short glitch on a click and on a window opening, PodRcr's malfunction in small (decision 5.12); off under `reduceFlashes`. */
  readonly uiGlitch: boolean;
  /** The phone buzzes in a fight (shots, hits, kills, hard landings). */
  readonly haptics: boolean;
  /** Walking bob, hit shake and sprint widening of the camera; the engine reads it. */
  readonly cameraMotion: boolean;
  /** The breach minigame has no timer. */
  readonly untimedBreach: boolean;
  /** Colour tokens for colour vision deficiencies (each token has an icon as well). */
  readonly colorblind: ColorblindMode;
  // Wave 2 (ADR-0035).
  /** Radio station playing, null when off. */
  readonly radioStation: RadioStationId | null;
  /** Objective and fixer markers on the minimap; off is the no-markers mode. */
  readonly mapMarkers: boolean;
  /** Outlines of interactive objects in the world; the engine reads it. */
  readonly highlights: boolean;
  /** Language of the menus and texts (ADR-0056); a player setting, never in the save. */
  readonly locale: Locale;
}

/** Horizontal field of view by default, degrees (ADR-0049; the engine's DEFAULT_HORIZONTAL_FOV). */
export const DEFAULT_HORIZONTAL_FOV = 80;

/** Horizontal field of view the settings allow, degrees. */
export const HORIZONTAL_FOV_RANGE: readonly [number, number] = [70, 100];

/** Render resolution the settings allow, as a share of the full one (the engine's RENDER_RESOLUTION_RANGE), in steps of 5%. */
export const RENDER_RESOLUTION_SETTING_RANGE: readonly [number, number] = [0.5, 1];

/** Vertical field of view from the hip (radians) for the setting on a screen of `aspect`, as the camera does it. */
export const hipVerticalFov = (horizontalDegrees: number, aspect: number): number => verticalFov(degToRad(horizontalDegrees), aspect);

export const DEFAULT_SETTINGS: SettingsVm = {
  quality: "high",
  characterTextures: "standard",
  contactShade: true,
  bloom: true,
  renderResolution: 1,
  aimMode: "hold",
  crouchMode: "toggle",
  sprintMode: "hold",
  sprintLiftsCrouch: false,
  shoulder: "right",
  mouseSensitivity: 1,
  adsSensitivity: 1,
  invertY: false,
  touchSensitivity: 1,
  touchFire: "separate",
  padSensitivity: 1,
  padDeadzone: 0.12,
  padCurve: "classic",
  aimAssist: "standard",
  drivingAssist: "full",
  horizontalFov: DEFAULT_HORIZONTAL_FOV,
  volume: 0.6,
  musicVolume: 0.55,
  sfxVolume: 0.9,
  ambienceVolume: 0.7,
  dialogueVolume: 1,
  radioVolume: 0.55,
  bindings: {},
  hints: true,
  autosave: true,
  hudAlwaysShow: false,
  damageNumbers: "hit",
  hudScale: 1,
  subtitleScale: 1,
  linePace: 1,
  lineAutoAdvance: true,
  subtitleBackground: false,
  legibleFont: false,
  reduceFlashes: false,
  uiGlitch: true,
  haptics: true,
  cameraMotion: true,
  untimedBreach: false,
  colorblind: "off",
  radioStation: null,
  mapMarkers: true,
  highlights: true,
  locale: DEFAULT_LOCALE,
};

/** A first-run hint: the keys (as labels) and the action, e.g. ["W", "A", "S", "D"] and a catalog key for "move". */
export interface HintVm {
  readonly id: string;
  readonly keys: readonly string[];
  readonly text: string;
}

/** One remappable control, as the settings list shows it (the app fills the list from the engine's key map). */
export interface ControlBindingVm {
  readonly action: string;
  readonly label: string;
  /** Current codes (defaults or the player's), e.g. "KeyW", "Mouse0", "WheelDown". */
  readonly codes: readonly string[];
}
