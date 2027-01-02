import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { type Page, expect, test } from "@playwright/test";
import { type Frame, freeze, gameState, perf, place, sampleNow, startNewGame, step, teleport, teleportTo, waitForGame, waitForPlay } from "./helpers";

const budgets = JSON.parse(readFileSync("tools/perf-budgets.json", "utf8")) as {
  scenes: Record<string, { drawCalls: number; activeMeshes: number; activeTriangles?: number }>;
};

/**
 * Keeps a sample in reports/perf.json at once, so a failed test (which restarts the worker)
 * does not lose the others'. Frame time is reported, not checked: under SwiftShader it measures
 * the runner, not the game (ADR-0046).
 */
const record = (scene: string, sample: unknown) => {
  mkdirSync("reports", { recursive: true });
  const file = "reports/perf.json";
  const report = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>) : {};
  writeFileSync(file, JSON.stringify({ ...report, [scene]: sample }, null, 2));
};

test("NPR reference frame matches the approved snapshot", async ({ page }) => {
  await page.goto("/?reference");
  await waitForGame(page);
  // The reference frame stops rendering once Lublin round it is built in detail (ADR-0045).
  await page.waitForFunction(() => window.__seki!.still, null, { timeout: 60_000 });
  // Pixels straight from the canvas (ADR-0046): an element screenshot waits for the compositor,
  // which under SwiftShader in CI did not settle within the expect timeout.
  const png = await page.evaluate(() => window.__seki!.capture!());
  expect(Buffer.from(png.slice(png.indexOf(",") + 1), "base64")).toMatchSnapshot("reference-m0.png", { maxDiffPixelRatio: 0.02, threshold: 0.2 });
});

test("reference scene stays within the perf budget", async ({ page }) => {
  await page.goto("/?reference");
  await waitForGame(page);
  // The reference frame draws only its still (G-001): the sample is of the snapshot's frame.
  await page.waitForFunction(() => window.__seki!.still, null, { timeout: 60_000 });
  within("reference", await perf(page));
});

/** Checks a sample against its scene's budget and keeps it for the report. */
function within(scene: string, sample: Awaited<ReturnType<typeof perf>>) {
  record(scene, sample);
  const budget = budgets.scenes[scene]!;
  expect(sample.drawCalls).toBeLessThanOrEqual(budget.drawCalls);
  expect(sample.activeMeshes).toBeLessThanOrEqual(budget.activeMeshes);
  // Pieces baked into one mesh (trees, bollards, chains) cost no draw call but triangles: a ceiling where the phone needs one.
  if (budget.activeTriangles !== undefined) expect(sample.activeTriangles).toBeLessThanOrEqual(budget.activeTriangles);
}

/**
 * A new game in TPP, frozen: the simulation steps only from the test. Started as soon as the title
 * shows, its buttons pressed in the page (G-1166): the title's backdrop compiling and Playwright's
 * clicks behind it took about 90 s, and the scenes' start ran past the 90 s limit. The mouse is never taken (G-2215):
 * asked for it, headless Chromium sent the page mouse moves of its own in an endless loop (90 000 in ten seconds), which
 * held more than one of CI's four cores through the scene, and the frames SwiftShader draws on them took up to twice as long.
 */
const startTpp = async (page: Page, query: string) => {
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException("no mouse in a frozen game", "NotAllowedError"));
  });
  await page.goto(query);
  await startNewGame(page);
  await waitForPlay(page);
  await freeze(page);
  await step(page, 1, { toggleCamera: true });
};

/** Pages whose game in TPP is already running (`cityScenes`): a scene there only moves the player. */
const running = new WeakSet<Page>();

/** The scenes' walks were counted at the run of 4.2 m/s; at 3.5 the same ground takes 1.2 times the steps. */
const WALK_SCALE = 4.2 / 3.5;

/** The player put at a spot of Lublin (ADR-0045) in TPP and walked a little; a new game first unless the page runs one. */
const tppAt = async (page: Page, at: { frame?: Frame; x: number; z: number; y?: number; yaw: number; walk: number }, query = "/?seed=3&models=off") => {
  if (!running.has(page)) await startTpp(page, query);
  if (at.frame) await teleportTo(page, await place(page, at.frame, at.x, at.z), at.yaw);
  else if (at.y !== undefined) await teleportTo(page, { x: at.x, y: at.y, z: at.z }, at.yaw);
  else await teleport(page, at.x, at.z, at.yaw);
  // As far as the scenes were set up for: the run is 3.5 m/s since 21.11 (4.2 before), so 1.2 times the steps.
  await step(page, Math.round(at.walk * WALK_SCALE), { moveZ: 1 });
};

/**
 * The city's scenes in TPP share one game (ADR-0046, 21.11): the title screen and a new game took
 * about 30 s of each scene's 55 (some 50 s of 85-90 on a slow runner, past the 90 s limit with
 * the frames), so the game starts once and each scene only puts the player at its spot and walks.
 * In order, as before, P-2 after P-1, the building site at Zielona (24.11), then W-3's bridge and hall (28.11);
 * the phone scenes keep a game of their own (another quality).
 */
test.describe("the city in TPP, one game", () => {
  test.describe.configure({ mode: "serial" });
  let page: Page;
  test.beforeAll(async ({ browser }, info) => {
    page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport ?? null });
    await startTpp(page, "/?seed=3&models=off");
    running.add(page);
  });
  test.afterAll(async () => {
    await page?.close();
  });

  test("Krakowskie Przedmieście in TPP stays within the perf budget", async () => {
    // The deptak west of the clinic and Neon Koi, walking east between the tenements.
    await tppAt(page, { x: 270, z: -81, yaw: Math.PI / 2, walk: 60 });
    expect((await gameState(page)).district).toBe("shinsekai-7");
    within("krakowskie-tpp", await sampleNow(page));
  });

  test("the Rynek in TPP stays within the perf budget", async () => {
    // Up Bramowa from Brama Krakowska onto the Rynek, the Trybunał ahead.
    await tppAt(page, { x: 520, z: -63, yaw: Math.atan2(41, 23), walk: 60 });
    expect((await gameState(page)).district).toBe("kanal");
    within("rynek-tpp", await sampleNow(page));
  });

  test("Aleja Tysiąclecia on Podzamcze in TPP stays within the perf budget", async () => {
    // Where the market stood until ADR-0063 moved it to Alchemia: on the avenue, looking west towards Plac Zamkowy.
    await tppAt(page, { x: 795, z: 339, yaw: -Math.PI / 2, walk: 30 });
    expect((await gameState(page)).loadedChunks).not.toContain("krakowskie-2-0");
    within("podzamcze-tpp", await sampleNow(page));
  });

  test("Alchemia's T1 in TPP stays within the perf budget", async () => {
    // On T1 north of the food hall (ADR-0074 stage 1), walking south to its lit front and the way in: the hall in the frame.
    await tppAt(page, { x: 418, z: 78, yaw: Math.PI, walk: 20 });
    expect((await gameState(page)).loadedChunks).toContain("krakowskie-2-1");
    within("alchemia-tpp", await sampleNow(page));
  });

  test("Alchemia's stairs down to T2 in TPP stays within the perf budget", async () => {
    // On the stairs from T1 down to T2 (ADR-0074 stage 2), walking down north-north-east: T2, the Arkady's arches and their upper floor in the frame.
    await tppAt(page, { x: 429.5, z: 79, yaw: 0.25, walk: 20 });
    expect((await gameState(page)).loadedChunks).toContain("krakowskie-2-1");
    within("alchemia-t2-tpp", await sampleNow(page));
  });

  test("Alchemia's car park P-1 in TPP stays within the perf budget", async () => {
    // On P-1 under the car park (ADR-0074 stage 4), on the apron by the ramp's foot walking north-west to the hand-over cabins: the cabins, the deck and the ramp in the frame.
    await tppAt(page, { x: 410, z: 22.5, y: -6.4, yaw: -Math.PI / 4, walk: 12 });
    const s = await gameState(page);
    expect(s.loadedChunks).toContain("krakowskie-2-1");
    within("alchemia-p1", await sampleNow(page));
  });

  // In the shared game since 24.11, as the building site at Zielona after it: on its own each paid a new game (some 50 s
  // of a slow runner's 90); P-2 ran out of time on main and on pull requests three times that day, Zielona once.
  test("Alchemia's car park P-2 in TPP stays within the perf budget", async () => {
    // In P-2's automated store under P-1 (ADR-0074 stage 5a), on the service aisle by the control room walking north-west:
    // the racks with the cars on their pallets, the robots' lane with its orange beacons, the flight from P-1 in the frame.
    await tppAt(page, { x: 413.5, z: 8, y: -9.2, yaw: -Math.PI / 5, walk: 12 });
    const s = await gameState(page);
    expect(s.loadedChunks).toContain("krakowskie-2-1");
    within("alchemia-p2", await sampleNow(page));
  });

  test("the building site at Zielona 5A in TPP stays within the perf budget", async () => {
    // On Zielona south-west of the site's gate (ADR-0087), walking north-east to it: the fence with its ads, the gate and
    // the board, the containers and the crane over the dig in the frame (no scaffold since G-893: its wall bears a venue's board).
    await tppAt(page, { x: 238.8, z: -6.5, yaw: 0.675, walk: 20 });
    expect((await gameState(page)).loadedChunks).toContain("krakowskie-1-1");
    within("zielona-budowa-tpp", await sampleNow(page));
  });

  // In the shared game since 28.11, as P-2 and Zielona since 24.11: on its own each W-3 scene paid the title screen and
  // a new game (41 s and 17 s on a slow runner) of its 90 s, and ran out of time on main and on three pull requests that
  // day. The teleport from Zielona streams the Krakowskie chunks out: the bridge's exact chunk check holds (session test).
  test("Tessen's W-3 from the Lutosławski bridge at night in TPP stays within the perf budget", async () => {
    // On the bridge's deck (+1.8 over W-3's floor), walking east along it towards the wagon gate:
    // the tower, the pier, the quay and the hall's shell over the river (ADR-0082).
    await tppAt(page, { x: 2460.2, z: 422.5, y: -26.75, yaw: 2.11, walk: 30 });
    expect([...(await gameState(page)).loadedChunks].sort()).toEqual(["nabrzeze-0-1", "nabrzeze-w3"]);
    within("w3-zewnatrz", await sampleNow(page));
  });

  test("Tessen's W-3 hall from the aisle in TPP stays within the perf budget", async () => {
    // Inside the assembly hall (ADR-0082 stage 2) by the wagon airlock, walking east along the
    // production aisle towards the test chamber's gate: the belts, the arms, the gallery and the crane.
    await tppAt(page, { x: 2511, z: 418, y: -28.6, yaw: Math.PI / 2, walk: 20 });
    expect((await gameState(page)).loadedChunks).toContain("nabrzeze-w3");
    within("w3-hala", await sampleNow(page));
  });

});

const NIGHT_CAR = { lane: "Aleja Tysiąclecia#podzamcze-0-0.5:0>Aleja Unii Lubelskiej#podzamcze-2-0.3:0", index: 7, x: 806.15, z: 333.81 };

/** The size of the shots, and the small one their game starts and settles at (G-2215). */
const SHOT = { width: 1280, height: 720 };
const SETTLING = { width: 320, height: 180 };

/**
 * The cars at night and the shopper by day share one game (G-1440), the cars first: the timetables run on the day as well
 * as the hour, and on the night after the shopper's morning the named car is elsewhere. Her scene puts the world back to
 * 21:00 itself (`jump`), and either runs alone as well. It settles at 320 x 180, and only its two shots are drawn whole
 * (G-2215): a frame of the square at 1280 x 720 takes SwiftShader 4-6 s of all four cores on CI's machines, and the scene
 * drew some eight of them.
 */
test.describe("the cars at night and the shopper by day, one game", () => {
  let page: Page;
  test.beforeAll(async ({ browser }, info) => {
    page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: SETTLING });
    await startTpp(page, "/?seed=3&models=off");
  });
  test.afterAll(async () => {
    await page?.close();
  });

  /**
   * ADR-0134 stage 1: the street's cars at night with their dipped beams on (after PodRcr's headlights: a soft cone from each
   * lamp, a pool of light on the road ahead, a glare on the glass looking at the camera). Aleja Tysiąclecia on Podzamcze at
   * 22:00:03, the game frozen on the simulation's clock: one car named by its lane and index (`NIGHT_CAR`), which the
   * timetable puts 11 m from the player, and the camera 16 m ahead of it, to its side, looking back at it. Nothing in the
   * frame comes of how the traffic drove before (#1894: the car with the most cars round it after three minutes of driving
   * was a different car whenever the traffic changed). The frame's draw calls and time go to the report (no budget of its own).
   */
  test("the avenue's traffic at night matches the approved snapshot", async () => {
    await page.setViewportSize(SHOT);
    const shot = await page.evaluate(async (named) => {
      const s = window.__seki!;
      const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      s.simClock!(true);
      // 22:00 on the second: the game ran some steps in real time before the freeze (as many as the machine managed, a
      // second of game time each), and the wait command moves the clock by whole minutes. Stepped to the next minute first,
      // the wait lands on 22:00:00, and it puts every car of the timetables back where its timetable says (`RESYNC`).
      const minute = s.state().clock;
      for (let i = 0; i <= 60 && s.state().clock === minute; i++) s.step(1);
      const [h, m] = s.state().clock.split(":").map(Number) as [number, number];
      // The avenue's map tiles just before she goes there: a step far from them lets them go again.
      await s.tilesAt(795, 339);
      s.wait((22 * 60 - (h * 60 + m) + 1440) % 1440);
      // Onto the avenue only now, in the step of the wait: come from afar she finds every car where its timetable has it. There
      // before it, a car due by her was kept from appearing in her sight, or not, by the steps before the freeze (G-2125).
      s.teleport(795, 339, -Math.PI / 2);
      // A step holds till the tiles' ring has moved round her (`SessionLoop.holding`), and the wait with it.
      for (let i = 0; i < 20 && s.state().clock !== "22:00"; i++) s.step(1);
      s.step(2);
      const car = s.cars().find((c) => c.lane === named.lane && c.index === named.index);
      if (!car) return { error: `no car ${named.index} of ${named.lane} at ${s.state().clock}` };
      if (Math.hypot(car.x - named.x, car.z - named.z) > 1) return { error: `the car at (${car.x}, ${car.z}), not (${named.x}, ${named.z}): its timetable changed, name another` };
      const [fx, fz] = [Math.sin(car.yaw), Math.cos(car.yaw)];
      s.view({ x: car.x + fx * 16 + fz * 3, y: car.y + 3.2, z: car.z + fz * 16 - fx * 3 }, { x: car.x + fx * 4, y: car.y + 0.6, z: car.z + fz * 4 });
      // No frame between the steps (some 2 s each under SwiftShader): in a game stepped by hand the city's detail round the
      // camera builds in one frame (`MapCity.stepped`), and a car new to the view comes in with its beam settled (G-1684).
      // The frame's cost on this machine (SwiftShader: the rasteriser runs on the CPU, so the beams' fill shows) is the last
      // one's, the frame the shot reads: no frame more, as each took 6-13 s in CI (#1894), where the test has 90 s.
      const from = s.frames!();
      let [t0, frameMs] = [performance.now(), 0];
      // Two at least: the cars' programs compile in the first, which has none of them. The shadow's own settling took four till the
      // figures had a map apart (ADR-0142), and the city may be settled at once now.
      while (!(s.frames!() > from + 1 && s.citySettled())) {
        const at = s.frames!();
        while (s.frames!() === at) await frame();
        [frameMs, t0] = [Math.round((performance.now() - t0) * 10) / 10, performance.now()];
      }
      return { png: s.capture!(), perf: s.perf(), cars: s.cars().length, frames: s.frames!() - from, frameMs };
    }, NIGHT_CAR);
    if ("error" in shot) throw new Error(shot.error);
    record("noc-ruch", { ...shot.perf, cars: shot.cars, frames: shot.frames, frameMs: shot.frameMs });
    expect(shot.perf.byName["vehicle-beams"] ?? 0, "the beams drawn").toBeGreaterThan(0);
    expect(Buffer.from(shot.png.slice(shot.png.indexOf(",") + 1), "base64")).toMatchSnapshot("noc-reflektory.png", { maxDiffPixelRatio: 0.02, threshold: 0.2 });
  });

  /**
   * ADR-0128 stage 2: the market's shopper on Plac Litewski by day, her shopping in her hands as she walks between the
   * benches, from a fixed camera ahead of her. Nothing in the shot hangs on the scenes before it: the player is put on the
   * square at 21:00, its passers-by come in on its benches; at 10:21 the shopper is on the leg with her shopping
   * (`marketStop`) and sets off. Found by what she does (`doing()`), all in one call of the page. The figures run on the
   * simulation's clock and the film grain holds (`simClock`): the frozen game draws them the same each frame and each run
   * (the walk no longer hangs on the seconds a frame takes under SwiftShader), checked by a second shot.
   */
  test("a shopper with her bag matches the approved snapshot", async () => {
    await page.setViewportSize(SETTLING);
    const found = await page.evaluate(async () => {
      const s = window.__seki!;
      const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      s.simClock!(true);
      // Onto the square at night (the game starts on the deptak): its passers-by come in on their benches.
      await s.tilesAt(128, -30);
      s.teleport(128, -30, Math.PI);
      s.step(5);
      // From 21:00:00 to the second, the world rebuilt as a load would: the steps the game ran in real time before the
      // freeze (their number depends on the machine) left the clock some seconds past the minute, which the wait command
      // (whole minutes) kept, and the shot hung on the machine (G-1732). A step brings the night's passers-by in, then the
      // wait: a jump straight to 10:21, or a wait in the jump's first step, puts the shopper at her leg's end, standing.
      s.jump({ clock: { seconds: 21 * 3600 } });
      s.step(1);
      s.wait(13 * 60 + 21);
      let shopper: ReturnType<typeof s.doing>[number] | undefined;
      for (let i = 0; i < 20 && !shopper; i++) {
        s.step(i === 0 ? 1 : 15);
        shopper = s.doing().find((d) => d.activity === "carry_bag" && d.speed > 0.3);
      }
      if (!shopper) return false;
      // Her way from one more step; the camera ahead of her on it, a little to the side, at eye height.
      const { id, x: x0, z: z0 } = shopper;
      s.step(1);
      const { x, y, z } = s.doing().find((d) => d.id === id) ?? shopper;
      const len = Math.hypot(x - x0, z - z0) || 1;
      const [dx, dz] = [(x - x0) / len, (z - z0) / len];
      s.view({ x: x + dx * 4.5 - dz * 1.6, y: y + 1.6, z: z + dz * 4.5 + dx * 1.6 }, { x, y: y + 0.9, z });
      // Two frames without time bring her rig and her shopping in; half a second on, in one frame, they blend in.
      const shown = s.frames!();
      while (s.frames!() < shown + 2) await frame();
      s.step(30);
      const from = s.frames!();
      while (!(s.frames!() > from && s.citySettled())) await frame();
      return true;
    });
    expect(found, "a shopper walking with her shopping").toBe(true);
    await page.setViewportSize(SHOT);
    const shot = await page.evaluate(async (width) => {
      const s = window.__seki!;
      const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      // A whole frame at the shot's size, and the city settled in it. The canvas follows the window some frames later.
      while (document.querySelector("canvas")!.width !== width) await frame();
      const from = s.frames!();
      while (!(s.frames!() > from && s.citySettled())) await frame();
      const first = s.capture!();
      const later = s.frames!();
      while (s.frames!() < later + 1) await frame();
      // The same shot a frame on: under the snapshot's threshold (0.2) nothing moves in a frozen game with the figures on its clock.
      const pixels = async (url: string) => {
        const img = new Image();
        img.src = url;
        await img.decode();
        const c = new OffscreenCanvas(img.width, img.height).getContext("2d")!;
        c.drawImage(img, 0, 0);
        return c.getImageData(0, 0, img.width, img.height).data;
      };
      const [a, b] = [await pixels(first), await pixels(s.capture!())];
      let moved = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i]! - b[i]!), Math.abs(a[i + 1]! - b[i + 1]!), Math.abs(a[i + 2]! - b[i + 2]!)) > 51) moved++;
      return { first, moved: moved / (a.length / 4) };
    }, SHOT.width);
    // The signs' flicker and the skyline's lights still run on the frames' clock: a few pixels far off (some 10 of 921 600).
    expect(shot.moved).toBeLessThan(0.0005);
    expect(Buffer.from(shot.first.slice(shot.first.indexOf(",") + 1), "base64")).toMatchSnapshot("market-shopper-bag.png", { maxDiffPixelRatio: 0.02, threshold: 0.2 });
  });
});

/**
 * The superstructures of 2077 and the fronts under them (ADR-0143, P3a and P3b) at 22:00 in clear weather, from a fixed camera
 * on the deptak up at Neon Koi's aqueduct and Hotel Vanilla's capsules, in the whole of the full look: the only frame whose
 * shaders of that look a browser compiles (G-2259), so one that does not compile fails it at once, however little of the frame
 * it draws. A frozen game of its own, not the reference still: that one puts its own camera back as its screen changes. The game
 * starts before the test, as for the scenes above: on CI the title and the new game took 52-63 s of the 90, and the shot did not
 * fit in the rest (#2094). At 640 x 360: at 1280 x 720 the full look makes the start 1.4 times and the shot 1.5 times as
 * long, and the shot of the fronts alone already took 66 s of the 90 on the slow runners.
 */
test.describe("the superstructures of 2077, one game", () => {
  let page: Page;
  /** Fails with the browser's words for a shader that does not compile: the game waits for it, and the test would only run out of time. */
  let broken: Promise<never>;
  test.beforeAll(async ({ browser }, info) => {
    page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: { width: 640, height: 360 } });
    broken = new Promise((_, fail) => page.on("console", (m) => { if (/SHADER ERROR/.test(m.text())) fail(new Error(m.text().slice(0, 500))); }));
    broken.catch(() => {});
    await Promise.race([startTpp(page, "/?seed=3&models=off&look=full,elewacje&weather=clear"), broken]);
  });
  test.afterAll(async () => {
    await page?.close();
  });

  test("the superstructures of 2077 over Neon Koi match the approved snapshot", async () => {
    const shot = await Promise.race([broken, page.evaluate(async () => {
      const s = window.__seki!;
      const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      s.simClock!(true);
      // She stands aside, out of the camera's way.
      s.teleport(331.5, -72, 0);
      s.jump({ clock: { seconds: 22 * 3600 } });
      s.step(1);
      s.view({ x: 330, y: 0.9, z: -74 }, { x: 312, y: 17.8, z: -97 });
      const from = s.frames!();
      while (!(s.frames!() > from && s.citySettled())) await frame();
      return { png: s.capture!(), camera: s.camera!() };
    })]);
    expect(shot.camera.x, "the camera stands where it was put").toBeCloseTo(330, 1);
    expect(shot.camera.pitch, "and looks up at the roofs").toBeLessThan(-0.3);
    expect(Buffer.from(shot.png.slice(shot.png.indexOf(",") + 1), "base64")).toMatchSnapshot("nadbudowy-2077.png", { maxDiffPixelRatio: 0.02, threshold: 0.2 });
  });
});

test("a phone (low quality, 800x370) in Tessen's W-3 hall stays within the perf budget", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 370 });
  await tppAt(page, { x: 2511, z: 418, y: -28.6, yaw: Math.PI / 2, walk: 20 }, "/?seed=3&models=off&quality=low&touch");
  expect((await gameState(page)).loadedChunks).toContain("nabrzeze-w3");
  within("phone-w3-hala", await sampleNow(page));
});

test("a phone (low quality, 800x370) on the deptak stays within the perf budget", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 370 });
  await tppAt(page, { x: 270, z: -81, yaw: Math.PI / 2, walk: 60 }, "/?seed=3&models=off&quality=low&touch");
  within("phone-low", await sampleNow(page));
});



