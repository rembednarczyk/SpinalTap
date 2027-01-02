// @vitest-environment jsdom
import { FixedStepLoop } from "@seki/sim";
import { GpuPacer } from "@seki/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bootParams } from "../src/boot-params";
import { type CityCostHost, startCityCost } from "../src/city-cost";
import { playOnSpot } from "../src/crowd-trial";
import { CARD_RUN, CARD_TIMES, POWER_RUN } from "../src/city-cost-run";
import { PANEL_MS } from "../src/measure-panel";

/** `?koszt=karta` from its start to the line to copy: the trial's own wiring, on a page, a clock and a card of the test's. */

vi.mock("../src/crowd-trial", () => ({ playOnSpot: vi.fn(async () => {}) }));
/** The loop's pace, and what its next times are in place of it. */
const pace = vi.hoisted(() => ({ ms: 2, next: [] as number[] }));
vi.mock("../src/pace", () => ({ paceNow: () => pace.next.shift() ?? pace.ms }));

const PERIOD = 16;
const [STEP, PREPARE, DRAW] = [1, 3, 8];

const observable = () => {
  const runs = new Set<() => void>();
  return { add: (run: () => void) => (runs.add(run), run), remove: (run: () => void) => runs.delete(run), run: () => runs.forEach((r) => r()) };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  pace.ms = 2;
  pace.next = [];
  document.body.replaceChildren();
});

/** The page: its clock, its beat, its turns and its timers, all by hand. */
const page = (period = PERIOD) => {
  const at = { now: 0, beat: 0 };
  let ticked = 0;
  const turns: ((beat: number) => void)[] = [];
  const timers = new Map<number, () => void>();
  vi.spyOn(performance, "now").mockImplementation(() => at.now);
  vi.stubGlobal("requestAnimationFrame", (run: (beat: number) => void) => turns.push(run));
  vi.stubGlobal("setInterval", (run: () => void) => (timers.set(timers.size + 1, run), timers.size));
  vi.stubGlobal("clearInterval", (id: number) => timers.delete(id));
  Object.defineProperty(document, "timeline", { configurable: true, value: { get currentTime() { return at.beat; } } });
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  const turn = async () => {
    do at.beat += period;
    while (at.beat < at.now);
    at.now = at.beat;
    if (at.beat >= ticked + PANEL_MS) {
      ticked = at.beat;
      for (const run of [...timers.values()]) run();
    }
    for (const run of turns.splice(0)) run(at.beat);
    // What the page left for after its turn (`queueMicrotask`), and what waited for that.
    for (let i = 0; i < 3; i++) await Promise.resolve();
  };
  return { at, turn, timers };
};

/** A game whose card needs `card` ms a frame, whatever its pixels. */
const game = ({ at }: ReturnType<typeof page>, card: number | (() => number), period = PERIOD) => {
  let cardFree = 0;
  const fences = new Map<object, number>();
  const pacer = new GpuPacer({
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3,
    fenceSync: () => {
      const sync = {};
      fences.set(sync, cardFree);
      return sync as WebGLSync;
    },
    getSyncParameter: (sync) => (fences.get(sync)! <= at.now ? 3 : 4),
    deleteSync: (sync) => void fences.delete(sync!),
    isContextLost: () => false,
  }, undefined, () => at.now);
  const [begin, end, before, after] = [observable(), observable(), observable(), observable()];
  const loops: (() => void)[] = [];
  const engine = {
    onBeginFrameObservable: begin, onEndFrameObservable: end, webGLVersion: 1, activeRenderLoops: loops,
    getDeltaTime: () => period,
    getHardwareScalingLevel: () => 1, setHardwareScalingLevel: () => {}, resize: () => {},
    getRenderWidth: () => 1833, getRenderHeight: () => 616, getGlInfo: () => ({ renderer: "Adreno" }),
    runRenderLoop: (run: () => void) => void loops.push(run), stopRenderLoop: () => void loops.splice(0),
    readPixels: () => void (at.now = Math.max(at.now, cardFree)),
  };
  const still = { update: () => {}, show: () => {} };
  const session = { step: () => void (at.now += STEP), sim: { clock: "20:00", domain: {} }, tiles: null, screen: "playing", running: true };
  const loop = new FixedStepLoop({ now: () => at.now }, {
    update: () => session.step(),
    render: () => {
      at.now += PREPARE;
      if (!pacer.canDraw) return;
      before.run();
      at.now += DRAW;
      cardFree = Math.max(cardFree, at.now) + (typeof card === "number" ? card : card());
      after.run();
      pacer.drawn();
    },
  });
  loops.push(() => [begin.run, () => loop.frame(), end.run].forEach((run) => run()));
  const stage = { engine, pacer, options: {}, glow: { render: () => {} }, scene: { meshes: [], onBeforeRenderObservable: before, onAfterRenderObservable: after, postProcessManager: { _finalizeFrame: () => {} } } };
  const host = {
    params: { run: "card", off: [] }, quality: "high", stage, session, loop,
    renderer: { characters: still, crowd: still, drones: still, vehicles: { update: () => {} }, shadow: {}, lineArt: null, materials: { neon: { misty: true } } },
    debug: { step: () => {}, citySettled: () => true, modelsLoading: () => 0 },
    probe: { sample: () => ({ drawCalls: 364, activeTriangles: 5_190_000 }) },
    ui: { getState: () => ({ settings: { locale: "pl" } }) },
  } as unknown as CityCostHost;
  return { host, draw: () => loops.forEach((run) => run()) };
};

/** The whole run with a card of `card` ms: the line to copy, entry by entry, and when it was over. */
const runWith = async (card: number, period = PERIOD) => {
  const p = page(period);
  const { host, draw } = game(p, card, period);
  await startCityCost(host);
  while (p.timers.size > 0 && p.at.now < 400_000) {
    await p.turn();
    draw();
    // The frame's record is made after the turn.
    await Promise.resolve();
  }
  const line = document.querySelector<HTMLElement>('[data-testid="city-cost"]')!.dataset.line!.split(" | ");
  return { line, took: p.at.now, of: (name: string) => line.find((entry) => entry.startsWith(name))! };
};

describe("the run of the card on the page", () => {
  it("counts what the pacer held back and what the read waited for the card, and asks first in its window", async () => {
    const { line, took, of } = await runWith(40);
    // Each phase ends at the first look at the clock past its end, half a second later at most.
    expect(took).toBeLessThan(CARD_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure + 2 * 520));
    expect(of("baza")).toMatch(/^baza ×7 .*, opuszczone 363 \(5\.9\), /);
    // Asked first, a turn held back costs the simulation's step alone.
    expect(of("pytanie na początku")).toContain(", opuszczone 363 (1.4), ");
    expect(line.slice(-4, -2)).toEqual([
      "Ogranicznik czeka na zgłoszenie gotowej klatki: wstrzymał rysunek 150 razy na 100 klatek, a czy luźniejszy skróciłby klatkę, ten pomiar nie sprawdza (2 klatki w locie 0.0 ms, pytanie na początku 0.0 ms, szum 1.6); odświeżenia bez rysunku biorą 5.9 ms procesora na klatkę, z pytaniem na początku 1.4 ms",
      "Klatkę trzyma karta: trwa 40.0 ms, procesorowi i ekranowi wystarczy 16.0, połowa pikseli zmienia ją o 0.0 ms, a karta zajmuje od 40.0 do 48.0 ms.",
    ]);
    // The screen ends with the same answers at its top, where a phone on its side shows them, the pacer's last.
    const shown = document.querySelector('[data-testid="city-cost"] pre')!.textContent!.split("\n");
    expect(shown.slice(0, 6)).toEqual(["Gotowe: skopiuj wynik", ...line.slice(-3), line.at(-4), "baza: 40.0"]);
  });

  it("starts on the Rynek's spot, and with `,ulica` at the start of the perf scene of Krakowskie Przedmieście, looking along it", async () => {
    const { host } = game(page(), 6);
    await startCityCost(host);
    expect(vi.mocked(playOnSpot)).toHaveBeenLastCalledWith(host, undefined);
    const street = { ...host, params: { run: "card", off: ["street"], step: 0 } } as CityCostHost;
    await startCityCost(street);
    expect(vi.mocked(playOnSpot)).toHaveBeenLastCalledWith(street, { x: 274, z: -81, yaw: Math.PI / 2 });
  });

  it("draws every other refresh in the even window alone", async () => {
    const { line, of } = await runWith(6);
    expect(of("równe 30 kl./s")).toMatch(/^równe 30 kl\.\/s 32\.0 \(\+16\.0\), .* odświeżenia 0\/100\/0%/);
    expect(line.filter((entry) => entry.includes("odświeżenia 100/0/0%"))).toHaveLength(9);
    expect(line.at(-3)).toBe("Klatki nic nie trzyma: trwa 16.0 ms, czyli jedno odświeżenie ekranu (16.0 ms).");
  });

  it("draws 30 even frames a second on a faster screen, too: the gate is told its period", async () => {
    const { of } = await runWith(6, 7);
    expect(of("równe 30 kl./s")).toMatch(/^równe 30 kl\.\/s 35\.0 /);
  });
});

describe("the run of the full look's parts on its pages", () => {
  /** Follows the run from page to page, each a new game on `address`; the card's work is the sum of the look's parts. */
  const runPages = async (search: string, slower = 0) => {
    const pages: string[] = [];
    let next: string | null = `https://x.test/${search}`;
    let shown: string[] = [];
    let line: string[] = [];
    let took = 0;
    const told: (string | undefined)[] = [];
    const shares: unknown[] = [];
    let first: string[] | null = null;
    while (next !== null && pages.length < 20) {
      const href: string = next;
      next = null;
      vi.restoreAllMocks();
      document.body.replaceChildren();
      const p = page();
      vi.stubGlobal("location", { href, replace: (to: string) => void (next = to) });
      const { cost, look, pixels } = bootParams(new URL(href).search);
      const panel = () => document.querySelector<HTMLElement>('[data-testid="city-cost"]');
      const works = () => 20 + (look?.rooms ? 2 : 0) + (look?.dusk ? 3 : 0) + (look?.neons ? 4 : 0) + (look?.wet ? 5 : 0) + (panel()?.textContent?.includes("bez kreski") ? 0 : 12) - (panel()?.textContent?.includes("bez mgły") ? 1.5 : 0);
      const { host, draw } = game(p, works);
      if (pixels) Object.assign(host.stage.options, { pixels });
      await startCityCost({ ...host, params: cost } as CityCostHost);
      if (next !== null) continue;
      shares.push(pixels);
      pages.push(`${cost!.step} ${new URL(href).searchParams.get("look")}`);
      while (p.timers.size > 0 && p.at.now < 100_000) {
        await p.turn();
        draw();
        await Promise.resolve();
        const text = panel()!.querySelector("pre")!.textContent!.split("\n");
        if (text[0]!.startsWith("Nie ruszaj")) told[pages.length - 1] = text[3];
        if (text[0]!.startsWith("Nie ruszaj")) first ??= text.slice(1, 3);
      }
      pace.ms += slower;
      took += p.at.now;
      shown = panel()!.querySelector("pre")!.textContent!.split("\n");
      line = panel()!.dataset.line!.split(" | ");
    }
    return { pages, shown, line, took, told, first, shares };
  };

  it("keeps to the share of pixels of its address on every page, and names it with the way in the line to copy (ADR-0079 K2)", async () => {
    for (const [search, told] of [["&piksele=0.85", "0.85,skala"], ["&piksele=0.7,zwykle", "0.7,zwykle"]] as const) {
      const { line, shares } = await runPages(`?koszt=moc${search}`);
      expect(shares).toHaveLength(9);
      expect(new Set(shares.map((s) => JSON.stringify(s))).size).toBe(1);
      expect(line.find((entry) => entry.includes(" @"))).toContain(`, ekran 1024x768 @1, piksele=${told}, przeglądarka`);
    }
    const { line } = await runPages("?koszt=moc");
    expect(line.find((entry) => entry.includes(" @"))).toContain(", ekran 1024x768 @1, przeglądarka");
  });

  it("measures the ink without a loading, then a page a look, and tells what each part costs", async () => {
    const { pages, shown, line, took, told, first } = await runPages("?koszt=moc");
    const dry = "kreska,okna,wieze,mrok,neony";
    expect(pages).toEqual(["0 full", "5 kreska,wieze,mrok,neony,mokro", "6 full", `7 ${dry}`, "8 kreska,okna,wieze,neony", `9 ${dry}`, "10 kreska,okna,wieze,mrok", `11 ${dry}`, "12 full"]);
    expect(first).toEqual(["1 z 13: baza, ustalanie, 7 s", "zostało 3:35"]);
    // What was said on the first page before its windows were over, and on the last one.
    expect([told[0], told.at(-1)]).toEqual(["Strona wczyta się sama jeszcze tyle razy: 8. Tak ma być.", undefined]);
    expect(shown[1]).toBe("W pełnej mocy kosztują: kreska 12.0 ms, mokra ulica 5.0 (5.0 / 5.0 / 5.0), światło neonów 4.0 (sama mgła 1.5), mrok 3.0, okna 2.0 (szum 1.6); neony i mrok liczone bez mokrej ulicy.");
    expect(shown[2]).toBe(`tempo pętli przy oknach: ${POWER_RUN.map(() => "2.00").join(" / ")}`);
    expect(line.slice(-2)).toEqual(shown.slice(1, 3));
    expect(line[1]).toMatch(/^baza ×5 46\.0 /);
    // The short windows of the card's run, each phase half a second over at most.
    expect(took).toBeGreaterThan(POWER_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure));
    expect(took).toBeLessThan(POWER_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure + 2 * 520));
  });

  it("takes the faster of a window's two paces: the page's own start is still in the first one", async () => {
    // As the window is prepared, as it opens and as it closes.
    pace.next = [9, 6.68, 1.6, 9, 1.58, 3];
    const { shown } = await runPages("?koszt=moc");
    expect(shown[2]).toMatch(/^tempo pętli przy oknach: 1\.60 \/ 1\.58 \/ 2\.00 \/ /);
  });

  it("warns at the top of a phone that slows down on the way", async () => {
    const { shown } = await runPages("?koszt=moc&look=full,elewacje", 0.05);
    expect(shown[2]).toBe("tempo pętli przy oknach: 2.00 / 2.00 / 2.00 / 2.00 / 2.00 / 2.05 / 2.10 / 2.15 / 2.20 / 2.25 / 2.30 / 2.35 / 2.40");
    expect(shown[3]).toMatch(/^Uwaga: telefon zwolnił w trakcie o 20%/);
  });

  it("begins again where the windows before a page are not kept, those of the looks' run too", async () => {
    sessionStorage.setItem("seki-koszt", JSON.stringify({ windows: Array(9).fill({}), long: [], count: 0 }));
    const { pages } = await runPages("?koszt=moc&krok=11&look=full");
    expect([pages[0], pages.length]).toEqual(["0 full", 9]);
  });
});
