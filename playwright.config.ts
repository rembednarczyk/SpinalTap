import { defineConfig, devices } from "@playwright/test";

/** Preview port; E2E_PORT moves it when 4173 is taken (another checkout running its own preview). */
const PORT = Number(process.env.E2E_PORT ?? 4173);

/**
 * CI runs the specs in five groups of about equal time (history below, the current split at the end) (ADR-0046; the job limit is 25 min).
 * Playwright's own `--shard` splits by test count, which put every slow spec in one shard.
 * Six green runs of main on 17.11 (minutes, fastest-slowest runner; runners differ up to 1.8x):
 * group 1 npr-perf 9.2-12.7, gpu-queue 2.2-3.4, models 0.9-1.5, together 12.4-17.6; group 2
 * smoke 4.2-7.7, fpp-hands 3.3-6.0, together 7.5-13.6; group 3 13.8-23.5, and 24.5 on #663, where
 * the job ran out of time: touch-layout 3.5-6.7, ui-scale 3.4-4.7, graphics-toggles 1.9-3.8,
 * wait-window 1.4-2.8, touch 1.5-2.6, dialogue-fit 0.9-1.8, hud-layout 0.6-0.9. Since 17.11
 * ui-scale runs in group 2: the slowest runner then takes 17.6, 18.4 and 18.8 min, a median one
 * about 15. Group 3 takes everything else, so a new spec always runs. Unset: all specs (local).
 *
 * Four since 21.11: npr-perf grew from 7 scenes to 14 (Alchemia's T1, T2, P-1, P-2, Zielona, W-3
 * twice, the phones), and on a slow runner group 1 ran past the 25 min (main after #856: the TPP
 * scenes 1.4-1.5 min each, gpu-queue 3.6, models 1.8). Group 4 takes the later npr-perf scenes
 * (P-2, Zielona, both W-3, both phones) and gpu-queue; group 1 keeps the reference frame, the
 * first seven scenes and models. On the slow runner of #847 that is about 15 and 12 min.
 *
 * Later on 21.11 group 2 was the long one: 18.7-21.5 min on median runners and on the slow runner
 * of #853 past the 25 min (fpp-hands 4.6 and 3.4, smoke 9.9, ui-scale 4.6), while groups 1 and 4
 * took 5.8-8 and 6.2-12.6. fpp-hands moves with the first: its desktop test to group 1, its phone
 * test (by title) to group 4. About 12, 15 and 12-16 min on that runner.
 *
 * Then group 3 grew to 23.4 min on a median runner (#861: touch-layout 8.8, graphics-toggles 4.6,
 * wait-window 3.2, touch 3.1, dialogue-fit 2.2, hud-layout 1.1), groups 1, 2 and 4 some 8-10.
 * graphics-toggles and touch go with group 1 (their phone tests, by title, to group 4: all of touch),
 * wait-window to group 2: about 12, 12, 12.5 and 14 min on that runner.
 * On 26.11 group 2 took 20.4 min on a green run of main (smoke 9.8, ui-scale 7.0, wait-window 3.4), groups 1, 3
 * and 4 about 12, 16 and 12 (touch-layout 11.3 of group 3), and on slow runners group 2 ran past the 25 min
 * (#1051, #1054, #1052). The user's decision: split the heaviest files. smoke's real input and its two touch
 * layout tests (about 3 min) are `smoke-play.spec.ts`, in group 1 (no "phone" in their titles): about 15, 17,
 * 16 and 12 min.
 *
 * On 13.12 tiles-memory (ADR-0115 B3c8d3: the start, the quay and back, the city settling at each; 2.9 min locally,
 * models off) joins group 4, the shortest, by its title.
 *
 * Later on 13.12 group 2 ran out of the 25 min on #1743 (tests 1478 s: ui-scale 8.9 min, wait-window 5.2,
 * smoke 10.4 with a retry of its quicksave test). Medians of the clean runs since #1736 (13.12 18:40, 11-27
 * runs a spec, seconds on a median runner): smoke 341 (about 280 before #1736), ui-scale 430 (desktop 258,
 * phone 172), fpp-hands 377 (214, 163), wait-window 224, touch-layout 569, npr-perf 443 (259 in group 1, 184
 * in group 4), gpu-queue 230, touch 225, graphics-toggles 221 (157, 64), dialogue-fit 182, smoke-play 140,
 * models 92, tiles-memory about 86 (3 runs), hud-layout 76; groups 862, 995, 840 and 952. A smoke retry costs
 * about 150-200 s, and runners differ: 0.73-1.53 of the median (p90 1.35). fpp-hands goes to group 2,
 * ui-scale to groups 1 and 4 (by title, as fpp-hands did), tiles-memory to group 3: 906, 942, 925 and 875.
 * With setup and overhead (about 40 s) and one retry (about 200 s) the heaviest takes some 1185 s of the
 * 1500 on a median runner; on a p90 runner about 1310 s without a retry. *
 * On #1746 (a slow runner, 1.4 of the median) group 2 still took 1443 s of tests: fpp-hands 526, smoke 622
 * with a retry of its quicksave test (about 150 s), wait-window 287; group 1 736. sayAll then clicked through
 * each line a frame apart (1-2 s a frame under SwiftShader, 19 clicks in smoke's first talk); since it clicks
 * them in one task, smoke without a retry takes about 430 s there and group 2 about 1240 s, over 20 min.
 * wait-window moves to group 1, whole: group 1 about 1020 s on that runner, group 2 about 960 (1110 with a retry).
 *
 * On 17.12 the four groups ran out again: #1771 (a PR) had group 1 cut at 25 min 18 s with 16 of 18 tests green, group
 * 3 took 23.5, 4 17 and 2 13 min; #1782 had group 1 cut too; groups 3 of main 12.7-21.3 min. Medians of four green
 * runs of main of 17.12 plus #1771 (seconds a test on a median runner, wall time about 1.2 times the listed time, 1.06
 * for npr-perf): touch-layout 823 (eight phone and desktop tests, 721 phone), fpp-hands 490 (274 desktop, 216 phone),
 * ui-scale 396 (209 phone, 187 desktop), npr-perf 311, gpu-queue 274, touch 267, graphics-toggles 209, dialogue-fit
 * 209, wait-window 205, smoke 198, tiles-memory 187, smoke-play 135, hud-layout 115, models 86; 3904 in all. A fifth
 * group takes 700-800 s of tests each: 786, 795, 799, 801 and 722, with 20-45 s of setup and 60 s of job overhead,
 * about 14 min on a median runner and 19 on a 1.4 times slower one (the limit is 25). Setup was 13-46 s, one retry
 * costs 100-200 s.
 *
 * On 20.12 group 1 ran out of the 25 min three PRs in a row (#1954, #1957, #1960; 20-21 of 21 tests green, the job cut
 * at 25.2-25.3 min): npr-perf grew to 16 tests (night traffic, the market, W-3), about 17 min there, touch 5.3, the
 * phone tests of ui-scale 3.9. The other groups of those runs: 2 took 12.6-18.4 min, 3 9.5-10.5, 4 17.4-19.4, 5 10.9-13.9.
 * touch goes to group 3 and ui-scale's phone tests to group 5 (the rest): about 16, 13-18, 15-16, 17-19 and 15-18 min (G-1840).
 */
/**
 * Five groups since 17.12 (ADR-0046, last paragraph of the history above). Groups 1-4 are listed; the fifth takes
 * everything they do not list (touch-layout's and ui-scale's phone tests today), so a new spec always runs and lands in the
 * lightest group. `grep` matches the file name and the titles, so one regex names a file and, where the file is
 * split, its desktop or phone tests. Check a change with `E2E_GROUP=n pnpm exec playwright test --list`.
 */
const GROUP_1 = /npr-perf\.spec\.ts/;
const GROUP_2 = /(dialogue-fit|hud-layout|smoke|models)\.spec\.ts|ui-scale\.spec\.ts(?!.*phone)/;
const GROUP_3 = /(gpu-queue|graphics-toggles|touch)\.spec\.ts|touch-layout\.spec\.ts.*desktop|fpp-hands\.spec\.ts.*phone/;
const GROUP_4 = /(tiles-memory|smoke-play|wait-window)\.spec\.ts|fpp-hands\.spec\.ts(?!.*phone)/;
const LISTED = [GROUP_1, GROUP_2, GROUP_3, GROUP_4];
const group = process.env.E2E_GROUP;
const groups =
  group === "1"
    ? { grep: GROUP_1 }
    : group === "2"
      ? { grep: GROUP_2 }
      : group === "3"
        ? { grep: GROUP_3 }
        : group === "4"
          ? { grep: GROUP_4 }
          : group === "5"
            ? { grepInvert: LISTED }
            : {};

export default defineConfig({
  testDir: "e2e",
  ...groups,
  timeout: 90_000,
  expect: { timeout: 20_000, toHaveScreenshot: { maxDiffPixelRatio: 0.02, threshold: 0.2 } },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  // On CI the github reporter adds each failure as a short annotation on the check run.
  reporter: [["list"], ["html", { open: "never", outputFolder: "reports/playwright" }], ...(process.env.CI ? ([["github"]] as const) : [])],
  snapshotPathTemplate: "{testDir}/__snapshots__/{testFilePath}/{arg}{ext}",
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 720 },
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } }],
  webServer: {
    command: `pnpm --filter @seki/app preview --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
