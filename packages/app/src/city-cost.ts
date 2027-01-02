import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import { CITY_PARTS, CityCost, FrameCost, countCityWork } from "@seki/engine";
import { translator } from "@seki/ui";
import { type CityCostParams, PIXEL_WAYS } from "./boot-params";
import { browserName } from "./browser-name";
import { CostMeter, LONG_KEPT, type LongFrame } from "./city-cost-meter";
import { powerRows } from "./city-cost-power";
import { type CostHitches, type CostMachine, type CostWindow, costLine, costRows, hitchRows, manualText, partName, spreadRow, workRows } from "./city-cost-report";
import { CARD_RUN, CARD_TIMES, CITY_RUN, CostRun, type CostVariant, LOOK_RUN, POWER_RUN, type PagedRun, drawsPage, isPaged, loadedBy, lookPage, loadingsAfter, pageEnd } from "./city-cost-run";
import { savingRows, verdictRows } from "./city-cost-verdict";
import { HudSync } from "./controllers/hud-sync";
import { type CrowdTrialHost, playOnSpot } from "./crowd-trial";
import { FrameGate } from "./frame-gate";
import type { GameSession } from "./game-session";
import { MeasurePanel } from "./measure-panel";
import { paceNow } from "./pace";
import { restPeriod } from "./screen-period";

export type CityCostHost = Omit<CrowdTrialHost, "params"> & { readonly params: CityCostParams };

/** The windows of each run that is not by hand. */
const RUNS = { city: CITY_RUN, card: CARD_RUN, look: LOOK_RUN, power: POWER_RUN } as const;

/** The screen's beat the running turn began on (ms): the time `requestAnimationFrame` hands all of its calls. */
const beatNow = (): number => Number(document.timeline.currentTime);

/** `,ulica`: on Krakowskie Przedmieście, looking east between the tenements, the heaviest of the perf scenes (`krakowskie-tpp`), with parked cars within the draw distance. */
const STREET = { x: 274, z: -81, yaw: Math.PI / 2 } as const;

/** What the pages of a run hand on, each run its own. */
const KEPT = { look: "seki-koszt", power: "seki-koszt-moc" } as const;

interface Kept {
  readonly windows: readonly CostWindow[];
  readonly long: readonly LongFrame[];
  readonly count: number;
}
const NOTHING: Kept = { windows: [], long: [], count: 0 };

/** The game in the measurement's hands. */
export interface HeldGame {
  /** Off, the simulation stands still. */
  running: boolean;
}

/**
 * Every step of `session` goes through `timed`, at one hour (a minute is an hour of the game: six of them would bring other
 * cars and lights), and without the player's hands when `still`: a touch must not turn the camera in the middle of a window.
 */
export const holdGame = (session: Pick<GameSession, "step" | "sim">, timed: (run: () => void) => void, still: boolean): HeldGame => {
  const held: HeldGame = { running: true };
  const step = session.step.bind(session);
  const { clock } = session.sim;
  session.step = (input: InputFrame) =>
    timed(() => {
      if (!held.running) return;
      step(still ? EMPTY_INPUT : input);
      Object.assign(session.sim.domain, { clock });
    });
  return held;
};

/** The screen stays on while the page is looked at, where the browser can hold it. */
const holdScreen = (): void => {
  const ask = () => {
    if (document.visibilityState === "visible") void navigator.wakeLock?.request("screen").catch(() => {});
  };
  document.addEventListener("visibilitychange", ask);
  ask();
};

const readKept = (run: PagedRun): Kept => {
  try {
    return (JSON.parse(sessionStorage.getItem(KEPT[run]) ?? "null") as Kept | null) ?? NOTHING;
  } catch {
    return NOTHING;
  }
};

const minutes = (ms: number): string => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Measures the screen's period for the window `run` settles for, in place of the one before: a phone lowers its refresh rate on the way. */
export const restForWindow = async (engine: Parameters<typeof restPeriod>[0], meter: CostMeter, run: CostRun, next?: Parameters<typeof restPeriod>[1]): Promise<void> => {
  meter.rest = await restPeriod(engine, next);
  run.rested(performance.now());
};

/** What the city costs on this machine (ADR-0079 E3b, `?koszt=`): the crowd trial's place, one part or look out at a time. */
export const startCityCost = async (host: CityCostHost): Promise<void> => {
  const { params, stage, renderer, session } = host;
  const paged = isPaged(params.run) ? params.run : null;
  const kept = paged ? readKept(paged) : NOTHING;
  // A page past the run's end, or one whose pages before it are not measured, starts the run again.
  const page = paged && params.step < RUNS[paged].length && params.step <= kept.windows.length ? params.step : 0;
  if (paged && !(page === params.step && drawsPage(location.href, page, paged))) return location.replace(lookPage(location.href, page, paged));
  await playOnSpot(host, params.off.includes("street") ? STREET : undefined);
  // The wait for the hour is a command: done in this step, before the clock is held.
  host.debug.step(1);
  const loaded = performance.now();
  const { gl, meter, tag } = meterOf(host, loaded, params.run === "panel" ? await restPeriod(stage.engine) : null);
  const held = holdGame(session, (run) => gl.step(run), params.run !== "panel");
  const parts = new CityCost({ stage, renderer });
  gl.split.watch(parts, "waitForCard", () => "ask");
  const gate = params.run === "card" ? new FrameGate({ loop: host.loop, engine: stage.engine, pacer: stage.pacer, beat: beatNow, period: () => meter.rest }) : null;
  Object.assign(window, { __cityCost: { parts, held } });
  const apply = (off: readonly CostVariant[]) => {
    parts.only(CITY_PARTS.filter((p) => off.includes(p)));
    held.running = !off.includes("simulation");
    gate?.set(off.includes("first") ? "first" : off.includes("even") ? "even" : null);
  };
  if (params.run === "panel") {
    apply(params.off);
    return showManual(host, meter, gl.gpuAvailable, tag);
  }
  holdScreen();
  const variants = RUNS[params.run];
  const before = page > 0 ? kept : NOTHING;
  const windows = before.windows.slice(0, page);
  const end = paged ? pageEnd(paged, page) : variants.length;
  let pace: number | null = null;
  const paced = () => paceNow(() => performance.now());
  const run = new CostRun(variants, {
    apply: (variant) => {
      tag.now = null;
      apply([variant]);
      paced();
    },
    rest: () => void restForWindow(stage.engine, meter, run),
    open: () => {
      pace = paced();
      gl.skip();
      tag.now = partName(run.variant, translatorOf(host));
      meter.reset();
    },
    close: (variant) => {
      tag.now = null;
      const window = windowOf(host, meter, variant);
      // Once more: as the first window opens the page may still be busy with its own start, and a loop it breaks into is no pace.
      windows.push({ ...window, pace: pace === null ? null : Math.min(pace, paced()) });
    },
    stop: () => {
      tag.now = null;
    },
  }, page, end, params.run === "card" || params.run === "power" ? CARD_TIMES : undefined);
  const hitches = (): CostHitches => ({ count: before.count + meter.longCount, long: [...before.long, ...meter.long].slice(-LONG_KEPT) });
  showRun(host, { run, of: variants.length, windows, hitches, gpuTime: gl.gpuAvailable, between: paged ? loaded : 0, loadings: paged ? loadingsAfter(paged, end) : 0 }, () => {
    apply([]);
    if (!paged || end === variants.length) return;
    sessionStorage.setItem(KEPT[paged], JSON.stringify({ windows, ...hitches() } satisfies Kept));
    location.replace(lookPage(location.href, end, paged));
  });
};

const translatorOf = ({ ui }: CityCostHost) => translator(ui.getState().settings.locale);

/** Names the page's own parts of the processor's time in `split`: the tiles' stream and the HUD. */
export const countSessionWork = (split: FrameCost["split"], tiles: GameSession["tiles"]): void => {
  if (tiles) for (const call of ["ready", "pump", "stuck"] as const) split.watch(tiles, call, () => "tiles");
  split.watch(HudSync.prototype, "frame", () => "hud");
};

/** The frames' times into a meter; `tag.now` names the hitches of the moment. */
const meterOf = ({ stage, renderer, session, params }: CityCostHost, start: number, rest: number | null) => {
  const { engine, scene } = stage;
  const meter = new CostMeter(start, params.run === "panel" ? undefined : Infinity, rest);
  const tag: { now: string | null } = { now: null };
  const clock = () => performance.now();
  const gl = new FrameCost({
    engine, scene, clock,
    beat: beatNow,
    gl: engine.webGLVersion >= 2 ? (engine._gl as WebGL2RenderingContext) : null,
    // Not the function itself: the browser takes it only as its own window's.
    after: (run) => queueMicrotask(run),
    onFrame: (frame) => meter.add(frame, tag.now),
    onGpu: (ms) => meter.addGpu(clock(), ms),
  });
  countCityWork(gl.split, { stage, renderer, refused: () => gl.refuse() });
  countSessionWork(gl.split, session.tiles);
  const turn = (at: number) => {
    meter.addTurn(at);
    requestAnimationFrame(turn);
  };
  requestAnimationFrame(turn);
  document.addEventListener("visibilitychange", () => gl.skip());
  return { gl, meter, tag };
};

const windowOf = ({ stage, probe }: CityCostHost, meter: CostMeter, variant: CostVariant): CostWindow => {
  const { drawCalls, activeTriangles } = probe.sample();
  return { ...meter.sample(), variant, pace: null, calls: drawCalls, triangles: activeTriangles, image: `${stage.engine.getRenderWidth()}x${stage.engine.getRenderHeight()}` };
};

/** The share of pixels and the way of `?piksele=`, in the address's words. */
const pixelsTold = (pixels: CityCostHost["stage"]["options"]["pixels"]): string =>
  pixels ? `, piksele=${pixels.share},${Object.entries(PIXEL_WAYS).find(([, way]) => way === pixels.way)![0]}` : "";

const machineOf = ({ stage, quality, params }: CityCostHost, gpuTime: boolean): CostMachine => ({
  run: params.run,
  street: params.off.includes("street"),
  quality,
  screen: `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}${pixelsTold(stage.options.pixels)}`,
  browser: browserName(navigator),
  card: stage.engine.getGlInfo().renderer,
  gpuTime,
});

/** `?koszt=panel`: the last 30 s and every hitch since the start, while the player walks and looks round as she likes. */
const showManual = (host: CityCostHost, meter: CostMeter, gpuTime: boolean, tag: { now: string | null }): void => {
  const t = translatorOf(host);
  const { off } = host.params;
  const name = off.length > 0 ? off.map((p) => partName(p, t)).join(" + ") : partName("base", t);
  tag.now = name;
  const panel = new MeasurePanel(document.body, "city-cost", () => {
    const window = { ...windowOf(host, meter, off[0] ?? "base"), name };
    const hitches = { count: meter.longCount, long: meter.long };
    return { text: manualText(window, hitches, t), line: costLine(machineOf(host, gpuTime), [window], hitches, t) };
  }, t);
  panel.follow();
};

interface RunView {
  readonly run: CostRun;
  /** How many windows it has. */
  readonly of: number;
  readonly windows: readonly CostWindow[];
  readonly hitches: () => CostHitches;
  readonly gpuTime: boolean;
  /** How long a page of the run takes to load. */
  readonly between: number;
  /** How often the page is still loaded for the windows after this one's. */
  readonly loadings: number;
}

/** Drives the run and tells how far it is; `done` once, when this page's part is over. */
const showRun = (host: CityCostHost, { run, of, windows, hitches, gpuTime, between, loadings }: RunView, done: () => void): void => {
  const t = translatorOf(host);
  const text = (): string => {
    const now = performance.now();
    // The answers first, what holds the frame and what could go before the pacer's: a phone on its side shows eleven lines,
    // and one picture of the screen has them.
    if (run.phase === "done") {
      const verdict = verdictRows(windows, t);
      return [t("cityCost.done"), ...verdict.slice(-1), ...savingRows(windows, t), ...powerRows(windows, t), ...verdict.slice(0, -1), ...costRows(windows, t), ...workRows(windows, t), spreadRow(windows, t), hitchRows(hitches(), t)[0]!].join("\n");
    }
    const where = { at: run.at, of, name: partName(run.variant, t), left: Math.ceil(run.left(now) / 1000) };
    return [t("cityCost.hold"), t(`cityCost.${run.phase}`, where), t("cityCost.left", { time: minutes(run.leftOfAll(now, between)) }), ...(loadings > 0 ? [t("cityCost.loadings", { count: loadings })] : [])].join("\n");
  };
  const panel = new MeasurePanel(document.body, "city-cost", () => ({ text: text(), line: costLine(machineOf(host, gpuTime), windows, hitches(), t) }), t, true);
  const { session, debug } = host;
  const from = performance.now();
  let loaded = false;
  // At once: a locked phone may stop the timers too, and the window would end on the first frame back.
  document.addEventListener("visibilitychange", () => run.tick(performance.now(), false));
  panel.follow(() => {
    const seen = document.visibilityState === "visible";
    // The game pauses itself when its page is left; the run goes on by itself when the player is back.
    if (seen && session.screen === "paused") session.resume();
    const now = performance.now();
    loaded ||= loadedBy(now - from, debug.citySettled(), debug.modelsLoading());
    run.tick(now, loaded && seen && session.running);
    if (run.phase !== "done") return false;
    done();
    return true;
  });
};
