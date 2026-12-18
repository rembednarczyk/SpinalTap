import { type Page, expect, test } from "@playwright/test";
import { freeze, startNewGame, waitForPlay } from "./helpers";

/**
 * ADR-0129 acceptance (G-1482): one W-3 gunner in its low cover behind belt L1, in the game with
 * its models on. The hall's loud sabotage set up as in `sim/test/fixtures/w3-cover-hall.ts` (the
 * job's guards down, the charges' case opened, the airlocks' three men in): the first man in is
 * the gunner, the other two are taken out of the world, so the frame holds one figure. Its hide
 * (crouched at its point, `cover` fully in, facing the belt and the player over it) and its peek
 * (standing at the same point, out of cover) read from the game's state; the hide matched against
 * an approved snapshot from a fixed camera, where the figure kneels turned to the belt, not with its
 * back to it as the clip's own turn left it before stage 2. The figures run on the simulation's
 * clock (`simClock`), so the frozen game draws the same frame each run.
 */

/** Spots of W-3 in its own frame (`sim/src/content/tessen-w3`), put in the world by `place("w3", …)`. */
const SPOT = {
  /** `W3_CORE_BLIND_SPOT`, where the sabotage is taken. */
  core: [2568.6, 438.4],
  /** By armoury S, facing its charges' case. */
  armoury: [2555, 402],
  /** `HER`: on the production aisle by station S2, north of belt L1. */
  her: [2537, 414.5],
  /** `W3_WAVE_AIRLOCKS[0]`: the first man in, the gunner. */
  airlock: [2506, 409.5],
} as const;
/** L1's cover points stand 0.7 m south of the belt (`BELT_L1.minZ` 410), facing north over it (yaw 0). */
const L1_POINT_Z = 410 - 0.7;
/** At its point: the walk stops within 0.35 m of it (`AT_POINT` of `ganger-cover`), and a margin. */
const AT_POINT = 0.5;
/**
 * Facing the belt: its yaw on the belt's side of the point (within 90 degrees of its facing), and
 * on the player over it (`yaw` stays the sim's, at the player: its eye and its shots take it). From the first point, 2520, the player by S2
 * is some 73 degrees off the point's facing.
 */
const FACING = Math.PI / 2;
/** On the player: within 0.15 rad of the bearing to her. */
const AT_HER = 0.15;
/** Sim steps a second (`SIM_HZ`). */
const HZ = 60;

/** The gunner as the spec reads it from the game. */
type Gunner = {
  x: number;
  z: number;
  yaw: number;
  toHer: number;
  phase: string | null;
  crouch: number;
  cover: { pointId: string; normal: number; low: boolean; t: number } | null;
};

/** Shortest turn from `a` to `b`, radians. */
const turn = (a: number, b: number): number =>
  Math.atan2(Math.sin(b - a), Math.cos(b - a));

/**
 * Steps till the gunner `id` is in `phase` (for `hide` fully in, `cover.t` 1), keeping the player
 * alive and still; its state then, or null if it does not come within `seconds`.
 */
const until = (
  page: Page,
  id: number,
  phase: "hide" | "peek",
  seconds: number,
) =>
  page.evaluate(
    ([gid, want, steps]): Gunner | null => {
      const s = window.__seki!;
      const sim = s.session.sim;
      const g = [...sim.world].find((e) => e.id === gid);
      for (let i = 0; i <= steps && g; i++) {
        const c = g.ai?.tactic?.cover;
        if (c?.phase === want && (want !== "hide" || (g.cover?.t ?? 0) >= 1)) {
          const her = sim.player()!.position;
          const toHer = Math.atan2(her.x - g.position.x, her.z - g.position.z);
          return {
            x: g.position.x,
            z: g.position.z,
            yaw: g.yaw,
            toHer,
            phase: c.phase,
            crouch: c.crouch,
            cover: g.cover ? { ...g.cover } : null,
          };
        }
        const p = sim.player()!;
        p.health = { ...p.health!, current: p.health!.max };
        s.step(1);
      }
      return null;
    },
    [id, phase, seconds * HZ] as const,
  );

/**
 * Steps the gunner `id` through its peek (at most `seconds`): its lowest crouch, whether its cover
 * went, how far it got from (x, z) and how far it turned from the point's facing (yaw 0).
 */
const peekRun = (
  page: Page,
  id: number,
  at: { x: number; z: number },
  seconds: number,
) =>
  page.evaluate(
    ([gid, x, z, steps]) => {
      const s = window.__seki!;
      const sim = s.session.sim;
      const g = [...sim.world].find((e) => e.id === gid)!;
      const run = { steps: 0, crouch: 1, coverGone: false, off: 0, turned: 0 };
      for (
        ;
        run.steps < steps && g.ai?.tactic?.cover?.phase === "peek";
        run.steps++
      ) {
        run.crouch = Math.min(run.crouch, g.ai.tactic.cover.crouch);
        run.coverGone ||= g.cover === undefined;
        run.off = Math.max(
          run.off,
          Math.hypot(g.position.x - x, g.position.z - z),
        );
        run.turned = Math.max(
          run.turned,
          Math.abs(Math.atan2(Math.sin(g.yaw), Math.cos(g.yaw))),
        );
        const p = sim.player()!;
        p.health = { ...p.health!, current: p.health!.max };
        s.step(1);
      }
      return run;
    },
    [id, at.x, at.z, seconds * HZ] as const,
  );

/**
 * The part of the 800x450 frame round the figure, from the camera `view` puts 3 m east, 2 m south
 * and 2.4 m over its cover point: the bay's floor, the belt's side and the figure in front of it.
 * Over the belt's near top edge (`EDGE`, the line y = y0 + slope (x - x0) of the frame, measured)
 * the crop is painted black: the units on the belt, the hall's arms, the crane and the guards of
 * the aisle beyond run on the frames' clock (not the figures', `simClock`), so they move between
 * two frames of the frozen game (some 1.2% of the whole frame's pixels, 0.14% of the crop).
 */
const CROP = { x: 240, y: 110, w: 260, h: 220 };
const EDGE = { x0: 300, y0: 102, slope: 0.34, margin: 2 };

/** Two frames drawn after the city settled, the figure dressed, then `CROP` of the canvas; the same crop a frame on, and the share of its pixels that moved. */
const shoot = (page: Page) =>
  page.evaluate(
    async ([box, edge]) => {
      const s = window.__seki!;
      const frame = () =>
        new Promise<void>((r) => requestAnimationFrame(() => r()));
      const from = s.frames!();
      while (
        !(s.frames!() > from && s.citySettled() && s.modelsLoading() === 0)
      )
        await frame();
      const settled = s.frames!();
      while (s.frames!() < settled + 2) await frame();
      const crop = async (url: string) => {
        const img = new Image();
        img.src = url;
        await img.decode();
        const c = new OffscreenCanvas(box.w, box.h);
        const g = c.getContext("2d")!;
        g.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
        const over = (x: number) =>
          edge.y0 + edge.slope * (x - edge.x0) + edge.margin - box.y;
        g.fillStyle = "#000";
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(box.w, 0);
        g.lineTo(box.w, over(box.x + box.w));
        g.lineTo(0, over(box.x));
        g.fill();
        const blob = await c.convertToBlob({ type: "image/png" });
        const png = btoa(
          Array.from(new Uint8Array(await blob.arrayBuffer()), (b) =>
            String.fromCharCode(b),
          ).join(""),
        );
        return { png, data: g.getImageData(0, 0, box.w, box.h).data };
      };
      const first = await crop(s.capture!());
      const later = s.frames!();
      while (s.frames!() < later + 1) await frame();
      const second = await crop(s.capture!());
      const [a, b] = [first.data, second.data];
      let moved = 0;
      for (let i = 0; i < a.length; i += 4)
        if (
          Math.max(
            Math.abs(a[i]! - b[i]!),
            Math.abs(a[i + 1]! - b[i + 1]!),
            Math.abs(a[i + 2]! - b[i + 2]!),
          ) > 51
        )
          moved++;
      return { png: first.png, moved: moved / (a.length / 4) };
    },
    [CROP, EDGE] as const,
  );

test("a W-3 gunner hides crouched behind belt L1 facing it, and stands to peek at its point", async ({
  page,
}) => {
  // About 100 s on a quiet machine (the start with the models some 50 s, the shot 25 s), 137 s at a load of 42.
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 800, height: 450 });
  await page.goto("/?seed=7&audio=off");
  await startNewGame(page);
  await waitForPlay(page);
  await freeze(page);
  // The loud sabotage, as the sim's fixture: taken at the core's blind spot, its guards down, the case opened.
  const wave = await page.evaluate(async (at) => {
    const s = window.__seki!;
    const sim = s.session.sim;
    s.simClock!(true);
    const go = async ([x, z]: readonly [number, number], yaw: number) => {
      const p = s.place("w3", x, 0, z);
      await s.tilesAt(p.x, p.z);
      s.teleport(p.x, p.z, yaw, 0, p.y);
    };
    await go(at.core, 0);
    s.step(1);
    sim.enqueue({ type: "accept-contract", kind: "sabotage" });
    s.step(1);
    const tag = `contract:${sim.domain.contracts.active!.id}`;
    const crew = () =>
      [...sim.world].filter(
        (e) => e.tag === tag && (e.health?.current ?? 0) > 0,
      );
    for (const e of crew()) e.health = { current: 0, max: e.health!.max };
    s.step(1);
    await go(at.armoury, Math.PI);
    s.step(1);
    s.step(1, { interact: true });
    await go(at.her, Math.PI);
    const men = crew();
    const first = s.place("w3", at.airlock[0], 0, at.airlock[1]);
    const g = men.find(
      (e) => Math.hypot(e.position.x - first.x, e.position.z - first.z) < 0.5,
    );
    // One gunner in cover (ADR-0129's acceptance): the other two out of the world, so the frame and the fight hold one figure.
    for (const e of men) if (e !== g) sim.world.remove(e);
    return {
      men: men.length,
      gunner: g?.enemy?.type ?? null,
      left: crew().length,
      id: g?.id ?? -1,
    };
  }, SPOT);
  expect(wave).toMatchObject({ men: 3, gunner: "tessen_guard", left: 1 });

  await page.waitForFunction(() => window.__seki!.modelsLoading() === 0, null, {
    timeout: 60_000,
  });
  const hide = await until(page, wave.id, "hide", 20);
  expect(hide, "the gunner hides at a cover point").not.toBeNull();
  const point = Number(hide!.cover!.pointId.replace("w3-l1-", ""));
  const at = await page.evaluate(
    ([x, z]) => window.__seki!.place("w3", x, 0, z),
    [point, L1_POINT_Z] as const,
  );
  expect(hide!.cover).toMatchObject({
    pointId: `w3-l1-${point}`,
    normal: 0,
    low: true,
    t: 1,
  });
  expect(hide!.crouch, "crouched behind the belt").toBeGreaterThan(0.95);
  expect(
    Math.hypot(hide!.x - at.x, hide!.z - at.z),
    "at its point",
  ).toBeLessThan(AT_POINT);
  expect(
    Math.abs(turn(hide!.yaw, hide!.cover!.normal)),
    "facing the belt",
  ).toBeLessThan(FACING);
  expect(
    Math.abs(turn(hide!.yaw, hide!.toHer)),
    "facing the player over it",
  ).toBeLessThan(AT_HER);

  // From the east of its bay, south of the belt: the figure crouched behind it, turned to it and to the player beyond.
  await page.evaluate(
    (p) =>
      window.__seki!.view(
        { x: p.x + 3, y: p.y + 2.4, z: p.z - 2 },
        { x: p.x, y: p.y + 0.6, z: p.z + 0.3 },
      ),
    at,
  );
  const shot = await shoot(page);
  expect(shot.moved).toBeLessThan(0.0005);
  expect(Buffer.from(shot.png, "base64")).toMatchSnapshot(
    "w3-gunner-cover-low.png",
    { maxDiffPixelRatio: 0.02, threshold: 0.2 },
  );

  const peek = await until(page, wave.id, "peek", 20);
  expect(peek, "the gunner stands to peek").not.toBeNull();
  // Up over the way out (EXIT_COVER_TIME 0.4 s, its crouch over 0.3 s): standing at the same point, out of cover, facing the belt.
  const run = await peekRun(page, wave.id, at, 10);
  expect(run.steps, "a peek longer than the way out").toBeGreaterThan(0.4 * HZ);
  expect(run.coverGone, "out of cover while it peeks").toBe(true);
  expect(run.crouch, "standing to fire over the belt").toBeLessThan(0.05);
  expect(run.off, "still at its point").toBeLessThan(AT_POINT);
  expect(run.turned, "still facing the belt").toBeLessThan(FACING);
});
