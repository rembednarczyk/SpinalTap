/**
 * The fixed sheets of the character preview (ADR-0132 E2b): the same poses, cameras and light for every
 * character, so two sheets differ by the character alone. Data only; `page/main.ts` draws them.
 */

export type Place = readonly [number, number, number];

/** Who may stand in a cell: the examined file, today's one, Seki, up to eight bodies and the cast in the line-up. */
export const BODIES = ["cialo-1", "cialo-2", "cialo-3", "cialo-4", "cialo-5", "cialo-6", "cialo-7", "cialo-8"] as const;
export const CAST = ["kaito", "genzo", "ume", "kurosawa"] as const;
export type Actor = "badany" | "dzis" | "seki" | (typeof BODIES)[number] | (typeof CAST)[number];

export interface Stance {
  readonly at?: Place;
  readonly yaw?: number;
  /** Metres a second: the walk's and the run's clips. */
  readonly speed?: number;
  readonly crouch?: number;
  /** The speed upwards of one off the ground (m/s). */
  readonly air?: number;
  readonly hurt?: number;
  /** 1 with the pistol up (Seki alone has one). */
  readonly aim?: number;
  readonly activity?: "talk" | "sit" | "phone";
}

export type Mouth = "blink" | "a" | "i" | "u" | "e" | "o";

export interface Cell {
  readonly label: string;
  readonly camera:
    | { readonly from: Place; readonly to: Place; readonly fov?: number }
    /** On a face: so far from the head bone, turned by so many degrees from its front. */
    | { readonly headOf: Actor; readonly distance: number; readonly angle: number; readonly fov: number }
    /**
     * No perspective: `height` metres in the picture, from the front with the floor 5 cm over its lower edge, or along the
     * figure's own axis `from` above (his front at the bottom of the picture) or below (his front at the top).
     */
    | { readonly ortho: true; readonly height: number; readonly from?: "above" | "below" };
  readonly who: Partial<Readonly<Record<Actor, Stance>>>;
  /** Steps of 1/30 s before the picture: the clip's phase. */
  readonly steps: number;
  readonly face?: Partial<Readonly<Record<Mouth, number>>>;
  /** The figures stay as the last cell left them (a turn round one pose). */
  readonly keep?: boolean;
  /** The file's own bind pose with the arms let down by so many degrees, in place of the game's clip. */
  readonly bindArms?: number;
}

export interface Sheet {
  readonly width: number;
  readonly height: number;
  readonly columns: number;
  /** 0 the night at 22, 1 the day at 13. */
  readonly daylight: 0 | 1;
  readonly cells: readonly Cell[];
  /** The picture is taken at the game's size and the middle of it, so many pixels wide, is shown enlarged. */
  readonly game?: { readonly width: number; readonly height: number; readonly crop: number };
}

const DEG = Math.PI / 180;

/** A figure at yaw 0 looks along +z, so its front camera stands there. */
const round = (angle: number, distance: number): { from: Place; to: Place; fov: number } => ({
  from: [Math.sin(angle * DEG) * distance, 1.1, Math.cos(angle * DEG) * distance],
  to: [0, 0.92, 0],
  fov: 0.72,
});

const body = (label: string, angle: number, stance: Stance, steps = 30, actor: Actor = "badany"): Cell => ({ label, camera: round(angle, 3.1), who: { [actor]: stance }, steps });

const face = (label: string, mouth: Cell["face"], angle = 0, actor: Actor = "badany"): Cell => ({
  label,
  camera: { headOf: actor, distance: 0.8, angle, fov: 0.42 },
  who: { [actor]: { activity: "talk" } },
  steps: 20,
  face: mouth,
});

const TALK: Stance = { activity: "talk" };

/** Six pictures of one run: the loop of an author's evening. */
const quick: Sheet = {
  width: 320,
  height: 480,
  columns: 6,
  daylight: 1,
  cells: [
    body("przód", 0, TALK, 20),
    body("bok", 90, TALK, 20),
    body("tył", 180, TALK, 20),
    body("chód", 90, { speed: 1.4 }, 25),
    body("siedzi", 60, { activity: "sit" }, 40),
    face("twarz", {}),
  ],
};

const turn: Sheet = {
  width: 400,
  height: 600,
  columns: 4,
  daylight: 1,
  cells: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({ ...body(`obrót ${a}°`, a, TALK, a === 0 ? 30 : 0), keep: a > 0 })),
};

/** Reference views without perspective: sizes read off one view hold in the others. */
const orthographic: Sheet = {
  width: 640,
  height: 1200,
  columns: 7,
  daylight: 1,
  cells: (
    [["przód", 0], ["trzy czwarte", 45], ["bok prawy", 90], ["tył", 180], ["bok lewy", 270], ["z góry", 0, "above"], ["z dołu", 0, "below"]] as const
  ).map(([label, turned, from]) => ({
    label,
    // The figure turns, not the camera: the light falls the same in every view.
    camera: { ortho: true, height: 1.85, ...(from && { from }) },
    who: { badany: { yaw: -turned * DEG } },
    steps: 30,
    bindArms: 58,
  })),
};

const poses: Sheet = {
  width: 400,
  height: 600,
  columns: 5,
  daylight: 0,
  cells: [
    body("stoi", 30, {}),
    body("chód 1", 90, { speed: 1.4 }, 25),
    body("chód 2", 90, { speed: 1.4 }, 33),
    body("bieg", 60, { speed: 5.5 }, 25),
    body("kuca", 30, { crouch: 1 }),
    body("siedzi", 40, { activity: "sit" }, 40),
    body("telefon", 20, { activity: "phone" }, 40),
    body("rozmowa", 0, TALK, 50),
    body("ranny chód", 40, { speed: 1.2, hurt: 1 }, 40),
    body("chód od przodu", 0, { speed: 1.4 }, 25),
  ],
};

const faces: Sheet = {
  width: 360,
  height: 360,
  columns: 4,
  daylight: 1,
  cells: [
    face("neutralna", {}),
    face("blink", { blink: 1 }),
    face("a", { a: 1 }),
    face("i", { i: 1 }),
    face("u", { u: 1 }),
    face("e", { e: 1 }),
    face("o", { o: 1 }),
    face("3/4", {}, 40),
  ],
};

/** The head alone from every side (ADR-0132 E3b): the hairline, the ear, what hangs from it and the collar's edge. */
const head: Sheet = {
  width: 460,
  height: 520,
  columns: 4,
  daylight: 1,
  cells: [0, 35, 90, 140, 180, 220, 270, 325].map((a) => ({
    label: `głowa ${a}°`,
    camera: { headOf: "badany", distance: 1, angle: a, fov: 0.46 },
    who: { badany: TALK },
    steps: a === 0 ? 20 : 0,
    keep: a > 0,
  })),
};

/** Seki's collar and nape as the game's camera has them, and from other sides: her arms up, and in a walk, a run and a crouch (ADR-0132). */
const collar: Sheet = {
  width: 480,
  height: 420,
  columns: 4,
  daylight: 1,
  cells: (
    [
      ["celuje, kamera gry", 168, 1.25, 1.62, { aim: 1 }, 30],
      ["celuje, lewy tył", 215, 1, 1.55, { aim: 1 }, 30],
      ["celuje, prawy bok", 90, 1, 1.5, { aim: 1 }, 30],
      ["celuje, przód", 20, 1, 1.5, { aim: 1 }, 30],
      ["chód, tył", 180, 1, 1.6, { speed: 1.4 }, 40],
      ["bieg, tył", 180, 1, 1.6, { speed: 3.3 }, 42],
      ["bieg, bok", 90, 1, 1.5, { speed: 3.3 }, 42],
      ["stoi, tył", 180, 1, 1.6, {}, 30],
    ] as const
  ).map(([label, angle, far, height, stance, steps]) => ({
    label,
    camera: { from: [Math.sin(angle * DEG) * far, height, Math.cos(angle * DEG) * far], to: [0, 1.36, 0], fov: 0.5 },
    who: { seki: stance },
    steps,
  })),
};

const talk: Sheet = {
  width: 960,
  height: 540,
  columns: 2,
  daylight: 0,
  cells: [
    { label: "oczami Seki, 1,6 m, noc", camera: { from: [0, 1.5, 1.6], to: [0, 1.42, 0] }, who: { badany: TALK }, steps: 40, face: { a: 0.6 } },
    {
      label: "zza ramienia Seki",
      camera: { from: [-0.55, 1.75, 3.8], to: [-0.1, 1.35, 0] },
      who: { badany: TALK, seki: { at: [0, 0, 1.6], yaw: Math.PI } },
      steps: 40,
      face: { a: 0.6 },
    },
  ],
};

/** From afar at the game's own 1280 x 720 and its field of view, the middle enlarged without smoothing. */
const afar = (metres: number): Sheet => ({
  width: 480,
  height: 540,
  columns: 1,
  daylight: 0,
  game: { width: 1280, height: 720, crop: Math.round(1900 / metres) },
  cells: [
    {
      label: `${metres} m, powiększenie ${(480 / Math.round(1900 / metres)).toFixed(1)}×`,
      camera: { from: [0.2, 1.5, metres], to: [0.2, 0.9, 0] },
      who: { badany: TALK, seki: { at: [0.75, 0, 0] } },
      steps: 20,
    },
  ],
});

const lineUp: Sheet = {
  width: 1500,
  height: 620,
  columns: 1,
  daylight: 1,
  cells: [
    {
      label: "szereg: Seki, badany, Kaito, Genzō, Ume, Kurosawa",
      camera: { from: [-1.75, 1.1, 5.2], to: [-1.75, 0.95, 0], fov: 0.42 },
      who: {
        seki: {},
        badany: { at: [-0.7, 0, 0], ...TALK },
        kaito: { at: [-1.4, 0, 0], ...TALK },
        genzo: { at: [-2.1, 0, 0] },
        ume: { at: [-2.8, 0, 0] },
        kurosawa: { at: [-3.5, 0, 0] },
      },
      steps: 20,
    },
  ],
};

/** Today's file and the new one under the same cameras: today's on the left. */
const beside: Sheet = {
  width: 400,
  height: 600,
  columns: 8,
  daylight: 1,
  cells: (["dzis", "badany"] as const).flatMap((who) => {
    const name = who === "dzis" ? "dziś" : "nowy";
    return [body(`${name}: przód`, 0, TALK, 30, who), body(`${name}: 3/4`, 40, TALK, 30, who), body(`${name}: tył`, 180, TALK, 30, who), face(`${name}: twarz`, {}, 20, who)];
  }),
};

/** Metres between two bodies of the row, and the camera's narrow angle: far off, so all are drawn at one scale. */
const APART = 0.85;
const FAR = 24;

/** Bodies side by side at one scale (the parameters of ADR-0132 E3c): front, side and back rows. */
export const bodiesSheet = (count: number): Sheet => {
  const middle = -((count - 1) * APART) / 2;
  const width = count * APART + 0.3;
  const high = 2.2;
  const px = 300;
  return {
    width: Math.round(width * px),
    height: Math.round(high * px),
    columns: 1,
    daylight: 1,
    cells: (
      [
        ["przód", 0],
        ["bok", 90],
        ["tył", 180],
      ] as const
    ).map(([name, turned]) => ({
      label: `${name}, ciała od lewej, jedna skala`,
      camera: { from: [middle, 1, FAR], to: [middle, 1, 0], fov: 2 * Math.atan(high / 2 / FAR) },
      who: Object.fromEntries(BODIES.slice(0, count).map((b, i) => [b, { at: [-i * APART, 0, 0], yaw: turned * DEG, ...TALK }])),
      steps: 30,
    })),
  };
};

export const SHEETS = {
  szybki: [quick],
  obrot: [turn],
  orto: [orthographic],
  pozy: [poses],
  miny: [faces],
  glowa: [head],
  kolnierz: [collar],
  rozmowa: [talk],
  odleglosci: [afar(3), afar(10), afar(25)],
  szereg: [lineUp],
  porownanie: [beside],
} as const satisfies Readonly<Record<string, readonly Sheet[]>>;
export type SheetName = keyof typeof SHEETS | "ciala";
export const SHEET_NAMES: readonly SheetName[] = [...(Object.keys(SHEETS) as (keyof typeof SHEETS)[]), "ciala"];

/** The pictures of a sheet's name; the row of bodies is as long as the files given. */
export const sheetsOf = (name: SheetName, bodies: number): readonly Sheet[] => (name === "ciala" ? [bodiesSheet(bodies)] : SHEETS[name]);

/** Everyone the sheets show, each once, in a fixed order: they are loaded before the first picture. */
export const actorsOf = (sheets: readonly Sheet[]): Actor[] => [...new Set(sheets.flatMap((s) => s.cells.flatMap((c) => Object.keys(c.who) as Actor[])))].sort();

/** The poses of the report in numbers, as cells without a picture. */
export const REPORT_POSES: readonly { readonly name: string; readonly standing: boolean; readonly stance: Stance; readonly steps: number }[] = [
  { name: "stoi", standing: true, stance: {}, steps: 30 },
  { name: "rozmowa", standing: true, stance: TALK, steps: 50 },
  { name: "chód 1", standing: false, stance: { speed: 1.4 }, steps: 25 },
  { name: "chód 2", standing: false, stance: { speed: 1.4 }, steps: 33 },
  { name: "bieg", standing: false, stance: { speed: 5.5 }, steps: 25 },
  { name: "kuca", standing: false, stance: { crouch: 1 }, steps: 30 },
  { name: "siedzi", standing: false, stance: { activity: "sit" }, steps: 40 },
];
