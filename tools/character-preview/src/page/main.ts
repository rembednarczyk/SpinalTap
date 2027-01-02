/**
 * The character preview's page (ADR-0132 E2b): the game's own renderer (toon, line art, grading, shadows,
 * retarget, clips) with one floor, no simulation and no city. The tool drives it through `window.preview`.
 */
import { BabylonRenderer, type CharacterModelManifest, type CharacterModelSpec, Stage, figureFacts, figureShape, headAt } from "@seki/engine";
import { bindPose } from "../bind-pose.ts";
import { CALM, type FilmShot, SEAT, doingAt, seatAt } from "../film-shots.ts";
import { type FigureReport, figureReport } from "../measure/report.ts";
import { type Actor, type Cell, REPORT_POSES, type Sheet, type Stance } from "../sheets.ts";

/** Any fixed seed: the clips and the blinks draw from it, so two runs give the same picture. */
const SEED = 1;
let random = SEED;
Math.random = () => ((random = (Math.imul(random, 1664525) + 1013904223) >>> 0) / 4294967296);

/**
 * The cast keys the actors borrow: the renderer asks the manifest by them and nothing else of it. Kaito, Genzo,
 * Ume and Kurosawa stand under their own.
 */
const KEYS = {
  badany: "mori",
  dzis: "tomo",
  kaito: "kaito",
  genzo: "genzo",
  ume: "ume",
  kurosawa: "kurosawa",
  "cialo-1": "hana",
  "cialo-2": "ren",
  "cialo-3": "fumiko",
  "cialo-4": "kenta",
  "cialo-5": "goro",
  "cialo-6": "oyaji",
  "cialo-7": "sachiko",
  "cialo-8": "tetsu",
} as const satisfies Record<Exclude<Actor, "seki">, string>;

const FLOOR = 900;
const BOX = 901;
/** Nobody is drawn here: where the figures load before the first picture. */
const FAR = -300;
/** Tries of 20 ms for the shaders and the models: a stuck one fails instead of hanging the tool. */
const PATIENCE = 3000;

const params = new URLSearchParams(location.search);
const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const stage = new Stage(canvas, { reference: false, quality: (params.get("quality") ?? "high") as "high" | "medium" | "low" });
const renderer = new BabylonRenderer(stage, { world: [], farCity: false, fogScale: 0.35, cityKit: null, cityProps: null, detailTextures: null, sheetShading: params.get("shading") !== "dawne" });
for (const m of renderer.farCity.meshes) m.setEnabled(false);
renderer.setWeather({ id: "clear", rain: 0, wetness: 0, cloud: 0.4, fog: 0, smog: 0 });
renderer.loading.stepped = true;
if (params.get("tekstury") === "ktx2") renderer.loading.compressTextures({ decoder: new URL("gra/ktx2/", document.baseURI).href });
const layFloor = (): void => {
  renderer.spawn(FLOOR, { kind: "block", size: { x: 80, y: 0.2, z: 80 }, material: "asphalt" }, { position: { x: 0, y: -0.1, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
};
layFloor();

/**
 * The entities of the cell. An id is the place in the cell, never the role: the phase of standing and the choice of
 * the gestures follow it, so a file alone in a cell stands the same as today's file, and gets the same report.
 */
const ids = new Map<Actor, number>();
const nap = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

const patiently = async (what: string, ready: () => boolean): Promise<void> => {
  for (let i = 0; !ready(); i++) {
    if (i >= PATIENCE) throw new Error(`${what}: brak odpowiedzi po ${(PATIENCE * 20) / 1000} s`);
    await nap(20);
  }
};

const standing = (stance: Stance) => {
  const [x, y, z] = stance.at ?? [0, 0, 0];
  return {
    position: { x, y, z },
    yaw: stance.yaw ?? 0,
    pitch: 0,
    speed: stance.speed ?? 0,
    ...(stance.crouch ? { crouch: stance.crouch } : {}),
    ...(stance.air !== undefined ? { air: stance.air } : {}),
    ...(stance.hurt ? { hurt: stance.hurt } : {}),
    ...(stance.aim ? { aim: stance.aim } : {}),
  };
};

const spawn = (who: Actor, stance: Stance): void => {
  const id = ids.get(who)!;
  const at = standing(stance);
  renderer.spawn(id, who === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", umbrella: false, cast: KEYS[who] }, at);
  if (who === "seki") renderer.playEffect({ kind: "weapon", entityId: id, drawn: !!stance.aim, instant: true });
  renderer.setActivity(id, stance.activity ?? null);
};

const wornBy = (who: Actor) => {
  const id = ids.get(who);
  return id === undefined ? null : renderer.stats.wornBy(id);
};

const holdFaces = (cell: Pick<Cell, "face" | "who"> | null): void => {
  for (const who of ids.keys()) wornBy(who)?.model.face?.hold(cell && cell.who[who] ? (cell.face ?? {}) : null);
};

/** Fresh figures in their stance, so a pose never depends on the cell before it. */
const place = async (who: Cell["who"], first = 1): Promise<void> => {
  random = SEED;
  holdFaces(null);
  for (const id of ids.values()) renderer.despawn(id, "unloaded");
  ids.clear();
  for (const [actor, stance] of Object.entries(who) as [Actor, Stance][]) {
    ids.set(actor, first + ids.size);
    spawn(actor, stance);
  }
  await patiently("modele", () => renderer.stats.modelsLoading === 0);
};

const walk = (steps: number): void => {
  for (let i = 0; i < steps; i++) renderer.frame(1 / 30);
};

const aim = (camera: Cell["camera"]): void => {
  const point = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z });
  if ("headOf" in camera) {
    const worn = wornBy(camera.headOf);
    const [x, y, z] = (worn && headAt(worn)) ?? [0, 1.5, 0];
    const turn = (camera.angle * Math.PI) / 180;
    // A little over the bone: the middle of the face.
    renderer.rig.setReferenceView(point([x + Math.sin(turn) * camera.distance, y + 0.07, z + Math.cos(turn) * camera.distance]), point([x, y + 0.07, z]));
  } else if ("ortho" in camera && camera.from !== undefined) {
    // A hair off the vertical, on the front's side: straight down there is no telling which way is up in the picture.
    renderer.rig.setReferenceView(point([0, camera.from === "above" ? 4 : -4, 0.004]), point([0, 0, 0]));
  } else if ("ortho" in camera) renderer.rig.setReferenceView(point([0, camera.height / 2 - 0.05, 4]), point([0, camera.height / 2 - 0.05, 0]));
  else renderer.rig.setReferenceView(point(camera.from), point(camera.to));
  renderer.frame(0);
  const lens = renderer.rig.camera;
  lens.mode = "ortho" in camera ? 1 : 0; // Camera.ORTHOGRAPHIC_CAMERA, Camera.PERSPECTIVE_CAMERA
  if ("ortho" in camera) {
    lens.orthoTop = camera.height / 2;
    lens.orthoBottom = -lens.orthoTop;
    lens.orthoRight = (lens.orthoTop * canvas.width) / canvas.height;
    lens.orthoLeft = -lens.orthoRight;
  } else if (camera.fov !== undefined) renderer.rig.camera.fov = camera.fov;
};

const light = (daylight: 0 | 1): void => renderer.playEffect({ kind: "time-of-day", daylight, hour: daylight === 1 ? 13 : 22 });

const draw = async (cell: Cell): Promise<void> => {
  // From below the floor would be all of the picture.
  renderer.despawn(FLOOR, "unloaded");
  if (!("ortho" in cell.camera && cell.camera.from === "below")) layFloor();
  if (!cell.keep) await place(cell.who);
  // The camera first: the clips' springs and the shadows settle under the one of the picture.
  aim(cell.camera);
  walk(cell.steps);
  aim(cell.camera);
  holdFaces(cell);
  if (cell.bindArms !== undefined)
    for (const who of ids.keys()) {
      const model = wornBy(who)?.model;
      if (model) bindPose(model.root.parent as never, new Set(model.meshes.flatMap((m) => m.skeleton ?? [])), cell.bindArms);
    }
  if (!stage.scene.isReady()) {
    stage.scene.render(); // asks for the shaders this picture needs
    await patiently("shadery", () => stage.scene.isReady());
  }
  // The film grain draws a number a render, and how many renders the shaders took is the machine's.
  random = SEED;
  stage.scene.render();
};

const caption = (g: CanvasRenderingContext2D, text: string, x: number, y: number): void => {
  g.fillStyle = "rgba(0,0,0,.6)";
  g.fillRect(x, y, g.measureText(text).width + 12, 24);
  g.fillStyle = "#fff";
  g.fillText(text, x + 6, y + 17);
};

/** Height over the floor, a line every half a metre: only a view without perspective has one scale. */
const heights = (g: CanvasRenderingContext2D, camera: { readonly height: number }, sheet: Sheet, x: number, y: number): void => {
  const metre = sheet.height / camera.height;
  g.fillStyle = "rgba(0,0,0,.35)";
  for (let h = 0; h < camera.height - 0.05; h += 0.5) {
    const at = Math.round(y + sheet.height - (h + 0.05) * metre);
    g.fillRect(x, at, 26, 2);
    g.fillText(`${h} m`, x + 32, at + 6);
  }
};

const preview = {
  /** Everyone of the sheets, dressed; the actors whose file the engine refused come back as null. */
  async load(files: Partial<Record<Actor, CharacterModelSpec>>): Promise<Partial<Record<Actor, boolean>>> {
    const { seki, ...cast } = files;
    const manifest: CharacterModelManifest = {
      ...(seki ? { heroine: seki } : {}),
      cast: Object.fromEntries(Object.entries(cast).map(([who, spec]) => [KEYS[who as keyof typeof KEYS], spec])),
    };
    renderer.loading.setCharacterModels(manifest);
    (Object.keys(files) as Actor[]).forEach((who, i) => {
      ids.set(who, i + 1);
      spawn(who, { at: [i * 3, 0, FAR] });
    });
    await patiently("modele", () => renderer.stats.modelsLoading === 0);
    return Object.fromEntries([...ids.keys()].map((who) => [who, wornBy(who) !== null]));
  },

  /** One picture as a PNG data URL. */
  async sheet(sheet: Sheet, captions: boolean): Promise<string> {
    const [w, h] = [sheet.game?.width ?? sheet.width, sheet.game?.height ?? sheet.height];
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    stage.engine.setSize(w, h);
    light(sheet.daylight);
    const out = document.createElement("canvas");
    out.width = sheet.width * sheet.columns;
    out.height = sheet.height * Math.ceil(sheet.cells.length / sheet.columns);
    const g = out.getContext("2d")!;
    g.font = "16px sans-serif";
    g.imageSmoothingEnabled = false;
    for (const [i, cell] of sheet.cells.entries()) {
      await draw(cell);
      const [x, y] = [(i % sheet.columns) * sheet.width, Math.floor(i / sheet.columns) * sheet.height];
      if (sheet.game) {
        const [cw, ch] = [sheet.game.crop, (sheet.game.crop * sheet.height) / sheet.width];
        g.drawImage(canvas, (w - cw) / 2, (h - ch) / 2, cw, ch, x, y, sheet.width, sheet.height);
      } else g.drawImage(canvas, x, y);
      if (captions) caption(g, cell.label, x, y);
      if (captions && "ortho" in cell.camera && cell.camera.from === undefined) heights(g, cell.camera, sheet, x, y);
    }
    return out.toDataURL("image/png");
  },

  /**
   * Pictures `from` to `from + count` of a shot of one figure (JPEG data URLs), 30 a second, on the spot; the first of a shot puts him there anew,
   * the rest go on from the last.
   */
  async film(who: Actor, shot: FilmShot, from: number, count: number): Promise<string[]> {
    canvas.style.width = `${shot.width}px`;
    canvas.style.height = `${shot.height}px`;
    stage.engine.setSize(shot.width, shot.height);
    if (from === 0) {
      light(1);
      renderer.despawn(BOX, "unloaded");
      const height = shot.seatHeight ?? SEAT.size.y;
      const [x, y, z] = seatAt(shot.yaw, height);
      if (shot.seat) renderer.spawn(BOX, { kind: "block", size: { ...SEAT.size, y: height }, material: "concrete" }, { position: { x, y, z }, yaw: shot.yaw, pitch: 0, speed: 0 });
      await place({ [who]: doingAt(shot, -shot.before) }, CALM);
      aim(shot.camera);
      walk(shot.before * 30);
      stage.scene.render();
      await patiently("shadery", () => stage.scene.isReady());
    }
    const out: string[] = [];
    for (let i = from; i < from + count; i++) {
      const stance = doingAt(shot, i / 30);
      renderer.updateTransform(ids.get(who)!, standing(stance));
      // The stool the engine brings stands where the hips would be without a clip.
      renderer.setActivity(ids.get(who)!, stance.activity ?? null, { seat: "scene" });
      walk(1);
      aim(shot.camera);
      stage.scene.render();
      out.push(canvas.toDataURL("image/jpeg", 0.92));
    }
    return out;
  },

  /** The report in numbers of one figure; null when the engine refused its file. `labels`: the file's materials by mesh. */
  async report(who: Actor, labels: Readonly<Record<string, string>>): Promise<FigureReport | null> {
    await place({ [who]: {} });
    const first = wornBy(who);
    if (!first) return null;
    const bind = figureShape(first, "bind");
    const facts = figureFacts(first);
    const poses = [];
    for (const { name, standing, stance, steps } of REPORT_POSES) {
      await place({ [who]: stance });
      holdFaces({ who: { [who]: stance } }); // no blink: it falls on a moment of its own
      walk(steps);
      poses.push({ name, standing, shape: figureShape(wornBy(who)!, "posed") });
    }
    return figureReport(facts, bind, poses, (part) => labels[part] ?? part);
  },
};

export type Preview = typeof preview;
declare global {
  interface Window {
    preview?: Preview;
  }
}
window.preview = preview;
