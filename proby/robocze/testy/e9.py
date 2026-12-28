f='e2e/graphics-toggles.spec.ts'; s=open(f).read()
i=s.index('test("desktop: contact shade'); j=s.index('test.describe("phone 844x390')
new='''/**
 * One game for the desktop's three checks: in one test the start, the way to the spot and five frames took up to 180 of its
 * 240 s on a slow runner (G-2000). The effects go first and leave both on, as the resolution's check found them.
 */
test.describe("desktop graphics switches, one game", () => {
  test.describe.configure({ mode: "serial" });
  let page: Page;
  let first: Awaited<ReturnType<typeof sampleNow>>;
  let noShade: number;
  const errors: string[] = [];

  test.beforeAll(async ({ browser }, info) => {
    errors.length = 0;
    page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport ?? null });
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto("/?seed=3&models=off");
    await startNewGame(page);
    await waitForPlay(page);
    await freeze(page);
    await step(page, 1, { toggleCamera: true });
    // A light spot of Podzamcze (about 1.2 million triangles drawn): the switches' passes are the same anywhere, and on
    // Krakowskie Przedmieście (270, -81; 6.9 million, the debt in `docs/backlog.md`) a frame took 4-7 s under SwiftShader,
    // which put the five samples past the test's time on a slow runner (22.11).
    await teleport(page, 520, -330, Math.PI / 2);
    await step(page, 30, { moveZ: 1 });
    // Stand still first: the moon shadow keeps its statics after a few frames without moving (#553),
    // so a frame taken while walking draws them again and counts 13 calls more than any later one.
    await step(page, 6);
    first = await sampleNow(page);
  });
  test.afterAll(async () => {
    await page?.close();
  });

  test("desktop: contact shade switches off at once, without a reload", async () => {
    await openSettings(page, "click");
    await expect(effect(page, "Contact shade", "On")).toHaveAttribute("aria-checked", "true");
    await expect(effect(page, "Bloom", "On")).toHaveAttribute("aria-checked", "true");
    await shot(page, "desktop-settings-on.png");
    await effect(page, "Contact shade", "Off").click();
    await expect(effect(page, "Contact shade", "Off")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("settings-reload")).toHaveCount(0);
    noShade = (await resumedSample(page)).drawCalls;
    // The contact shade's two passes leave the chain.
    expect(noShade).toBeLessThanOrEqual(first.drawCalls - 2);
    expect(errors).toEqual([]);
  });

  test("desktop: bloom switches off at once, and both come back", async () => {
    await openSettings(page, "click");
    await effect(page, "Bloom", "Off").click();
    await expect(effect(page, "Bloom", "Off")).toHaveAttribute("aria-checked", "true");
    await shot(page, "desktop-settings-off.png");
    const neither = (await resumedSample(page)).drawCalls;

    await openSettings(page, "click");
    await effect(page, "Contact shade", "On").click();
    await effect(page, "Bloom", "On").click();
    const last = await resumedSample(page);
    const calls = `on ${first.drawCalls}, no contact shade ${noShade}, neither ${neither}, back on ${last.drawCalls}`;
    test.info().annotations.push({ type: "draw calls", description: calls });
    console.log(`graphics toggles, draw calls: ${calls}`);
    // The bloom's own passes leave the chain too.
    expect(neither).toBeLessThan(noShade);
    // The same meshes in the first frame and the last: the switches change the passes, not what is in view. The drones
    // hold their time in a game stepped by hand; on the frames' clock one flew into the last frame on a runner (CI of
    // #1382: "drones" 0 -> 1, 60 -> 62 calls), which the calls alone did not name.
    expect(last.byName).toEqual(first.byName);
    expect(last.drawCalls).toBe(first.drawCalls);
    expect(errors).toEqual([]);
  });

  test("desktop: half the render resolution is half the canvas at once", async () => {
'''
o=s[i:j]
r=o[o.index('  // The render resolution: half'):o.rindex('});')]
new+=''.join('  '+l+'\n' if l else '\n' for l in r.rstrip('\n').split('\n'))+'  });\n});\n\n'
s=s[:i]+new+s[j:]
s=s.replace('import { freeze, newGame, sampleNow, step,','import { freeze, newGame, sampleNow, startNewGame, step,')
open(f,'w').write(s)
f='e2e/models.spec.ts'; s=open(f).read()
i=s.index('test("placeholder VRoid'); j=s.index('/**\n * ADR-0079 E3b, stage 2')
s=s[:i]+'''/**
 * One game: the start in a hook, then the cast's dressing and the frame's budget, each a test. In one they took up to 138 of
 * its 150 s on a slow runner (G-2016), most of it on the title screen and the start.
 */
test.describe("the placeholder VRoid cast, one game", () => {
  test.describe.configure({ mode: "serial" });
  let page: Page;
  const errors: string[] = [];
  /** Every character in the scene dressed, not only the first (ADR-0046). */
  const allDressed = (timeout: number) => page.waitForFunction(() => window.__seki!.dressed() > 0 && window.__seki!.modelsLoading() === 0, null, { timeout });

  test.beforeAll(async ({ browser }, info) => {
    errors.length = 0;
    page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport ?? null });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/?seed=11");
    await startNewGame(page);
    await waitForPlay(page);
    await freeze(page);
  });
  test.afterAll(async () => {
    await page?.close();
  });

  test("dresses the characters", async () => {
    await step(page, 1, { toggleCamera: true });
    await allDressed(80_000);
    expect(errors).toEqual([]);
  });

  test("stays within the frame's budget once dressed", async () => {
    await step(page, 10, { moveZ: 1 });
    await allDressed(30_000);
    await step(page, 1);
    // A frame drawn after the steps (G-495): the last one drawn before them may be the start's,
    // with no active meshes, and read at once it passed any draw-call budget.
    const perf = await sampleNow(page);
    const dressed = await page.evaluate(() => window.__seki!.dressed());
    test.info().annotations.push({ type: "models", description: `${dressed} dressed, ${perf.drawCalls} draw calls, ${perf.activeMeshes} active meshes` });
    // A new game wakes in the clinic in Lublin (ADR-0045) with Kaito, Mori, the Neon Koi cast and
    // the passers-by of the deptak in range, every one of them dressed.
    expect(perf.activeMeshes).toBeGreaterThan(0);
    expect(perf.drawCalls).toBeLessThanOrEqual(budget.drawCalls);
    expect(perf.activeMeshes).toBeLessThanOrEqual(budget.activeMeshes);
    expect(errors).toEqual([]);
  });
});

'''+s[j:]
s=s.replace('import { freeze, gameState, sampleNow, startNewGame, step, newGame, waitForGame, waitForPlay }','import { freeze, gameState, sampleNow, startNewGame, step, waitForPlay }')
open(f,'w').write(s)
