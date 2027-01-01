import type { StreetPropKind } from "./city-geo";

/**
 * Decals of Lublin 2077 (ADR-0058 stage 6): graffiti on walls without glass, house numbers by the
 * map's addresses, stickers on poles and cabinets, gully grates at the kerb. Each is a piece of the
 * street furniture (drawn only, no solid) whose variant packs its layout, so the importer, the
 * renderer and the glitch scan read one encoding. A wall decal stands at the middle of its bottom
 * edge on the wall's face, facing out (`yaw`); its bottom is `lift` metres over the piece's `y`
 * (the ground the game puts the furniture on). A sticker stands at its host's foot with the
 * host's yaw and names the face of the host it is on.
 */

export const DECAL_KINDS: ReadonlySet<StreetPropKind> = new Set(["graffiti", "house-plate", "sticker", "drain-grate"]);

/** Decals on a building's wall (the others are on a host piece or on the road). */
export const WALL_DECALS: ReadonlySet<StreetPropKind> = new Set(["graffiti", "house-plate"]);

const dm = (m: number, bits: number): number => Math.max(0, Math.min((1 << bits) - 1, Math.round(m * 10)));

export type GraffitiKind = "tag" | "throwup" | "piece" | "wild" | "roller" | "stencil" | "poster" | "mural" | "buff" | "hebi";

/** A design: its name, its kind, how wide it is to its height, and how wide it may be painted (m). */
export interface GraffitiDesign {
  readonly name: string;
  readonly kind: GraffitiKind;
  readonly aspect: number;
  readonly from: number;
  readonly to: number;
  /** How light its paint is all in all (linear, 0 to 1). */
  readonly light: number;
}

/** The designs in the order of their number in a graffiti's variant. `tools/graffiti/graffiti.py` writes the rows; do not edit them. */
export const GRAFFITI_TABLE: readonly GraffitiDesign[] = [
  { name: "remur", kind: "piece", aspect: 3.0588, from: 4.6, to: 6.2, light: 0.33 },
  { name: "nana", kind: "piece", aspect: 2.3704, from: 3.8, to: 6.0, light: 0.43 },
  { name: "akira", kind: "piece", aspect: 2.2391, from: 3.8, to: 5.8, light: 0.44 },
  { name: "mzyk", kind: "piece", aspect: 1.7013, from: 3.6, to: 5.0, light: 0.32 },
  { name: "kabel", kind: "piece", aspect: 2.9202, from: 4.4, to: 6.0, light: 0.36 },
  { name: "zgrzyt", kind: "wild", aspect: 2.2857, from: 4.8, to: 6.6, light: 0.42 },
  { name: "kleks", kind: "throwup", aspect: 2.1818, from: 2.2, to: 3.6, light: 0.42 },
  { name: "bzik", kind: "throwup", aspect: 1.7034, from: 2.0, to: 3.2, light: 0.49 },
  { name: "pyk", kind: "throwup", aspect: 1.2414, from: 1.8, to: 2.8, light: 0.48 },
  { name: "mgla", kind: "throwup", aspect: 2.0426, from: 2.2, to: 3.6, light: 0.35 },
  { name: "neko", kind: "throwup", aspect: 1.3061, from: 1.6, to: 2.6, light: 0.45 },
  { name: "gzyms", kind: "roller", aspect: 2.8194, from: 4.5, to: 11.5, light: 0.87 },
  { name: "jutro", kind: "roller", aspect: 4.4912, from: 5.0, to: 12.0, light: 0.4 },
  { name: "tag-remur", kind: "tag", aspect: 2.0, from: 1.3, to: 2.0, light: 0.4 },
  { name: "tag-nana", kind: "tag", aspect: 1.901, from: 1.2, to: 1.8, light: 0.33 },
  { name: "tag-akira", kind: "tag", aspect: 1.3913, from: 1.1, to: 1.6, light: 0.84 },
  { name: "tag-mzyk", kind: "tag", aspect: 1.5928, from: 0.9, to: 1.5, light: 0.59 },
  { name: "tag-kleks", kind: "tag", aspect: 1.8925, from: 0.9, to: 1.5, light: 0.88 },
  { name: "hebi", kind: "hebi", aspect: 1.4713, from: 1.2, to: 2.0, light: 0.82 },
  { name: "tag-ameonna", kind: "tag", aspect: 1.658, from: 0.9, to: 1.4, light: 0.34 },
  { name: "tag-oko", kind: "tag", aspect: 1.6244, from: 0.8, to: 1.4, light: 0.26 },
  { name: "koziolek", kind: "stencil", aspect: 0.944, from: 0.7, to: 1.2, light: 0.58 },
  { name: "porty", kind: "stencil", aspect: 0.6387, from: 0.7, to: 1.1, light: 0.25 },
  { name: "cebularz", kind: "stencil", aspect: 0.8736, from: 0.7, to: 1.1, light: 0.38 },
  { name: "kod", kind: "stencil", aspect: 0.7735, from: 0.7, to: 1.1, light: 0.83 },
  { name: "hebi-szablon", kind: "hebi", aspect: 1.1755, from: 0.8, to: 1.3, light: 0.5 },
  { name: "plakat-oko", kind: "poster", aspect: 0.7021, from: 0.7, to: 0.9, light: 0.41 },
  { name: "plakat-deszcz", kind: "poster", aspect: 0.6989, from: 0.7, to: 0.9, light: 0.42 },
  { name: "vlepki", kind: "poster", aspect: 1.3569, from: 0.8, to: 1.1, light: 0.46 },
  { name: "zamal-nie", kind: "buff", aspect: 1.6954, from: 2.4, to: 3.6, light: 0.33 },
  { name: "zamal", kind: "buff", aspect: 1.9768, from: 2.4, to: 3.6, light: 0.28 },
  { name: "karp", kind: "mural", aspect: 2.4836, from: 6.0, to: 9.5, light: 0.3 },
  { name: "zuraw", kind: "mural", aspect: 1.2344, from: 6.0, to: 12.5, light: 0.35 },
  { name: "zamal-bylo", kind: "buff", aspect: 1.262, from: 2.2, to: 3.2, light: 0.42 },
  { name: "zamal-walek", kind: "buff", aspect: 1.9349, from: 2.4, to: 3.8, light: 0.31 },
  { name: "zamal-neko", kind: "buff", aspect: 1.3474, from: 1.9, to: 2.8, light: 0.29 },
];

/**
 * A piece of graffiti: its design (`GRAFFITI_TABLE`), how wide it is and how high its bottom is over the ground (m, in 0.1 m
 * steps). Its height is its design's own to its width: a design is never stretched.
 */
export interface GraffitiLayout {
  readonly design: number;
  readonly width: number;
  readonly lift: number;
  /** Painted on the face of the building's plinth band (the renderer's dark stone round its foot), not on the wall behind it. */
  readonly band?: boolean;
  /** 0 fresh, 1 faded, 2 old: chipped and pale. */
  readonly age?: number;
  /** Its colours turned round the wheel, in eighths, its light kept; a tag's paint, one of `TAG_PAINTS`. */
  readonly hue?: number;
  /** 0 on the wall, 1 to 3 over what was painted there before it. */
  readonly layer?: number;
  /** In a paint that shines a little by night. */
  readonly glow?: boolean;
}

export const GRAFFITI_DESIGNS = GRAFFITI_TABLE.length;
/** The cans a tag is sprayed from: light ones for a dark wall, the last two for a light one. */
export const TAG_PAINTS = ["#f3f1ea", "#ff9a2f", "#ff86c2", "#c6ff3d", "#7fd4ff", "#ffe04a", "#1b1426", "#46127a"] as const;
/** The highest lift a graffiti variant and a plate variant hold (m), and the widest graffiti. */
export const GRAFFITI_MAX_LIFT = 51.1;
export const PLATE_MAX_LIFT = 6.3;
export const GRAFFITI_MAX_WIDTH = 12.7;

/** Bits 0-5 the design, 6-12 the width (dm), 13-14 the layer, 15-23 the lift (dm), 24 on the plinth band, 25-26 the age, 27-29 the hue, 30 the glow. */
export const graffitiVariant = (g: GraffitiLayout): number =>
  ((g.design & 63) | (dm(g.width, 7) << 6) | (((g.layer ?? 0) & 3) << 13) | (dm(g.lift, 9) << 15) | (g.band ? 1 << 24 : 0) | (((g.age ?? 0) & 3) << 25) | (((g.hue ?? 0) & 7) << 27) | (g.glow ? 1 << 30 : 0)) >>> 0;

export const graffitiLayout = (v: number): GraffitiLayout & { readonly height: number } => {
  const design = v & 63;
  const width = ((v >> 6) & 127) / 10;
  return {
    design,
    width,
    height: graffitiHeight(design, width),
    lift: ((v >> 15) & 511) / 10,
    age: (v >> 25) & 3,
    hue: (v >> 27) & 7,
    layer: (v >> 13) & 3,
    ...((v >> 24) & 1 ? { band: true } : {}),
    ...((v >> 30) & 1 ? { glow: true } : {}),
  };
};

/** How high a design is painted at a width (m). */
export const graffitiHeight = (design: number, width: number): number => width / (GRAFFITI_TABLE[design % GRAFFITI_DESIGNS]?.aspect ?? 1);

/** What a hand sprays leans (radians, to the reader's left): 3 to 12 degrees a tag, up to 5 a stencil and a poster; what is painted from a ladder stands straight. */
export const graffitiLean = (g: GraffitiLayout): number => {
  const kind = GRAFFITI_TABLE[g.design % GRAFFITI_DESIGNS]?.kind;
  const most = kind === "tag" || kind === "hebi" ? 9 : kind === "stencil" || kind === "poster" ? 2 : 0;
  if (most === 0) return 0;
  const roll = ((g.design * 37 + Math.round(g.width * 10) * 23 + (g.hue ?? 0) * 11 + (g.age ?? 0) * 5) % 16) / 15;
  // Two in three rise with the hand.
  return (((roll * 3) % 1 < 0.67 ? 1 : -1) * (3 + most * roll) * Math.PI) / 180;
};

/** A house number plate: the size every plate has (m), its number and letter from the map. */
export const HOUSE_PLATE = { width: 0.36, height: 0.24 } as const;

export interface PlateLayout {
  /** 1..999; 0 a plate with no number the map gives (a generic one). */
  readonly number: number;
  /** 0 none, 1..26 a..z. */
  readonly letter: number;
  readonly lift: number;
}

/** Bits 0-9 the number, 10-14 the letter, 15-20 the lift (dm). */
export const plateVariant = (p: PlateLayout): number => (Math.max(0, Math.min(999, p.number)) & 1023) | ((p.letter & 31) << 10) | (dm(p.lift, 6) << 15);

export const plateLayout = (v: number): PlateLayout => ({
  number: v & 1023,
  letter: (v >> 10) & 31,
  lift: ((v >> 15) & 63) / 10,
});

/** The number and letter of `addr:housenumber` (`12`, `12A`, `5/7` takes the first, `12-14` the first), or null. */
export const parseHouseNumber = (v: string | undefined): { number: number; letter: number } | null => {
  const m = /^\s*(\d{1,3})\s*([a-zA-Z])?(?![a-zA-Z])/.exec(v ?? "");
  if (!m) return null;
  const n = Number(m[1]);
  if (n < 1) return null;
  return {
    number: n,
    letter: m[2] ? m[2].toLowerCase().charCodeAt(0) - 96 : 0,
  };
};

/**
 * What a sticker may be stuck on, as the renderer draws it (`renderer/mapcity/prop-lamps.ts`,
 * `prop-street.ts`; `packages/engine/test/decal-models.test.ts` holds the two together): a box's faces (half sizes in the
 * host's frame, the faces a sticker may take: 0 +x, 1 -x, 2 +z, 3 -z) or a prism's (sides, its
 * radius at the foot `y0` and at `y1`, all its faces), and the heights a sticker's middle keeps to.
 */
export type StickerHost =
  | {
      readonly kind: StreetPropKind;
      readonly box: {
        readonly hx: number;
        readonly hz: number;
        readonly faces: readonly number[];
      };
      readonly low: number;
      readonly high: number;
    }
  | {
      readonly kind: StreetPropKind;
      readonly prism: {
        readonly sides: number;
        readonly y0: number;
        readonly r0: number;
        readonly y1: number;
        readonly r1: number;
      };
      readonly low: number;
      readonly high: number;
    };

/** In the order of their index in a sticker's variant. */
export const STICKER_HOSTS: readonly StickerHost[] = [
  // The square shaft 0.14 m; its front carries the LED strip.
  {
    kind: "lamp-modern-pole",
    box: { hx: 0.07, hz: 0.07, faces: [0, 1, 3] },
    low: 1.25,
    high: 1.9,
  },
  {
    kind: "lamp-road",
    prism: { sides: 8, y0: 0.3, r0: 0.11, y1: 8.5, r1: 0.07 },
    low: 1.25,
    high: 1.9,
  },
  {
    kind: "traffic-signal",
    prism: { sides: 8, y0: -0.1, r0: 0.07, y1: 3.3, r1: 0.07 },
    low: 1.5,
    high: 2.0,
  },
  {
    kind: "trolley-pole",
    prism: { sides: 8, y0: -0.2, r0: 0.14, y1: 7.8, r1: 0.1 },
    low: 1.25,
    high: 1.9,
  },
  // The cabinet's body 0.8 x 1.25 x 0.36 m; its amber lamp is at the right of the front, over the stickers.
  {
    kind: "street-cabinet",
    box: { hx: 0.4, hz: 0.18, faces: [0, 1, 2, 3] },
    low: 0.45,
    high: 0.8,
  },
];

/** The faces of a host a sticker may take. */
export const hostFaces = (h: StickerHost): readonly number[] => ("box" in h ? h.box.faces : Array.from({ length: h.prism.sides }, (_, k) => k));

/** A sticker: one of 8 designs, its host (`STICKER_HOSTS`), the face of it and the height of its middle (m, in 0.1 m steps). */
export interface StickerLayout {
  readonly design: number;
  readonly host: number;
  readonly face: number;
  readonly lift: number;
}

export const STICKER_DESIGNS = 8;
/** A sticker's size (m): narrower than an octagonal shaft's face of 0.07 m radius. */
export const STICKER = { width: 0.05, height: 0.07 } as const;

/** Bits 0-2 the design, 3-5 the host, 6-9 the face, 10-14 the lift (dm). */
export const stickerVariant = (s: StickerLayout): number => (s.design & 7) | ((s.host & 7) << 3) | ((s.face & 15) << 6) | (dm(s.lift, 5) << 10);

export const stickerLayout = (v: number): StickerLayout => ({
  design: v & 7,
  host: (v >> 3) & 7,
  face: (v >> 6) & 15,
  lift: ((v >> 10) & 31) / 10,
});

/**
 * Where a sticker's face is in its host's frame (x right, z front, before the host's yaw): the
 * outward normal and how far the face's plane stands from the host's axis at height `y`.
 */
export const hostFace = (h: StickerHost, face: number, y: number): { nx: number; nz: number; out: number } => {
  if ("box" in h) {
    const [nx, nz] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ][face & 3]!;
    return { nx: nx!, nz: nz!, out: nx !== 0 ? h.box.hx : h.box.hz };
  }
  const p = h.prism;
  // The prism's k-th face looks along the middle of its corners (`MeshSink.prism`); its plane is the apothem.
  const a = ((face % p.sides) + 0.5) * ((Math.PI * 2) / p.sides);
  const t = (y - p.y0) / (p.y1 - p.y0);
  const r = p.r0 + (p.r1 - p.r0) * t;
  return {
    nx: Math.cos(a),
    nz: Math.sin(a),
    out: r * Math.cos(Math.PI / p.sides),
  };
};

/**
 * A gully grate at the kerb (local x along the kerb, z towards it): its size (m) and the heights
 * of its underside and top over the terrain under its middle, which the carriageway is draped
 * `SURFACE_LIFT.road` over.
 */
export const DRAIN_GRATE = {
  length: 0.5,
  width: 0.3,
  bottom: 0.094,
  top: 0.112,
} as const;

/** A grate: one of two castings and the fall of the road under it along local x and z (m per m, in 1 % steps up to 15 %). */
export interface GrateLayout {
  readonly casting: number;
  readonly slopeX: number;
  readonly slopeZ: number;
}

export const MAX_GRATE_SLOPE = 0.15;

const pct = (s: number): number => Math.max(-15, Math.min(15, Math.round(s * 100))) + 16;

/** Bit 0 the casting, 1-5 the fall along x (+16, %), 6-10 across (+16, %). */
export const grateVariant = (g: GrateLayout): number => (g.casting & 1) | (pct(g.slopeX) << 1) | (pct(g.slopeZ) << 6);

export const grateLayout = (v: number): GrateLayout => ({
  casting: v & 1,
  slopeX: (((v >> 1) & 31) - 16) / 100,
  slopeZ: (((v >> 6) & 31) - 16) / 100,
});
