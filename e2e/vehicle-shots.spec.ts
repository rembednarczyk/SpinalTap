import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";

/**
 * Shots of the street's vehicles on their own (ADR-0058, ADR-0063 change of 4.12): the bodies of
 * `VEHICLE_SHOTS` (JSON list of [name, model, tint, door?, doorRight?], the door 0 shut .. 1 up, 6.12; the other seat's
 * door of Tessen's patrol car, ADR-0116 stage 5b2) parked side by side on a flat square of the map
 * preview (`?lublin-preview&kit`, the game's props files), each close up (three quarters front and
 * back) and from afar, by day and by night, and a car's cabin from inside its close-up (the driver's
 * eye ahead, and across from the passenger's seat to the driver's: the seat's room, 4.12). The PNGs go to
 * `SHOTS`; skipped without it, so the full suite in CI passes over it. The look a tint picks is the
 * renderer's (`pickVariant`).
 */
const listed = process.env.VEHICLE_SHOTS ?? '[["trolleybus","trolleybus",7]]';
const bodies = JSON.parse(listed) as [string, string, number, number?, number?][];
/** `VEHICLE_QUALITY=low`: the Low quality's versions (`-lite` near, no close-ups), as on a phone set to it. */
const quality = process.env.VEHICLE_QUALITY ? `&quality=${encodeURIComponent(process.env.VEHICLE_QUALITY)}` : "";

/** Metres between the vehicles' lanes, and the square around them. */
const GAP = 8;
const EDGE = 40;

interface Shot {
  readonly name: string;
  readonly position: { x: number; y: number; z: number };
  readonly target: { x: number; y: number; z: number };
}

/**
 * The camera's places round a vehicle at `x` (front +z): three quarters front and back, the side, straight ahead, from
 * above with its neighbours (the Datsun's own body beside a sedan's, 4.12), far, and a car's cabin.
 */
const shotsAt = (name: string, x: number, [width, length]: readonly [number, number], car: boolean, rise = 0): Shot[] => {
  const half = length / 2;
  const look = { x, y: 1.4, z: 0 };
  // The driver's seat as the simulation's (`driverSeat`): 0.42 of the half width to the left, 6.5 % of the length back.
  const seat = { x: x - 0.42 * (width / 2), z: -0.065 * length };
  const cabin: Shot[] = car
    ? [
        { name: `${name}-wnetrze`, position: { x: seat.x, y: rise + 1.0, z: seat.z }, target: { x: seat.x, y: rise + 0.85, z: seat.z + 3 } },
        { name: `${name}-wnetrze-bok`, position: { x: x + 0.4, y: rise + 1.0, z: seat.z }, target: { x: x - 1.5, y: rise + 0.45, z: seat.z } },
      ]
    : [];
  return [
    ...cabin,
    { name: `${name}-przod`, position: { x: x + 4 + half * 0.4, y: 1.7, z: half + 4 }, target: { x, y: 1.2, z: half * 0.3 } },
    { name: `${name}-tyl`, position: { x: x - 4 - half * 0.4, y: 1.7, z: -half - 4 }, target: { x, y: 1.2, z: -half * 0.3 } },
    { name: `${name}-bok`, position: { x: x - 3 - length * 0.9, y: 1.6, z: 0 }, target: look },
    // The passenger's side (+x), and the driver's door close by from ahead of it (her side, -x): its edges on the
    // body's lines, shut or up (6.12).
    { name: `${name}-bok-prawy`, position: { x: x + 3 + length * 0.9, y: 1.6, z: 0 }, target: look },
    ...(car ? [{ name: `${name}-drzwi`, position: { x: x - 2.6, y: 1.5, z: seat.z + 2.4 }, target: { x: x - 0.6, y: 0.75, z: seat.z } }] : []),
    // The camera low, a pedestrian's knee (#1378): the road under a hover's body, and its boot lid from behind.
    { name: `${name}-bok-nisko`, position: { x: x - 3 - length * 0.9, y: 0.45, z: 0 }, target: { x, y: 0.7, z: 0 } },
    { name: `${name}-tyl-nisko`, position: { x: x - 1.2, y: 0.6, z: -half - 3 }, target: { x, y: 0.9, z: -half * 0.3 } },
    // Straight from the front at its height, and from above: its width against its neighbours'.
    { name: `${name}-przod-wprost`, position: { x, y: 1.0, z: half + 6 }, target: { x, y: 0.7, z: 0 } },
    // Over the middle between it and the body listed before it (`GAP`), from a little behind: the two side by side.
    { name: `${name}-gora`, position: { x: x - GAP / 2, y: 15, z: -5 }, target: { x: x - GAP / 2, y: 0, z: 0 } },
    // Past the near versions' 90 m (`VEHICLE_LOD` high): the far one.
    { name: `${name}-daleko`, position: { x: x - 80, y: 8, z: 80 }, target: look },
  ];
};

test("shots of the vehicles' looks", async ({ page }) => {
  test.skip(!process.env.SHOTS, "SHOTS not set");
  // Some 10 s a shot under SwiftShader: 24 a body (12 places, by day and by night; 20 before the passenger's side and
  // the door, 6.12; 16 before the straight front and the top, 4.12).
  test.setTimeout(120_000 + bodies.length * 240_000);
  const out = process.env.SHOTS!;
  mkdirSync(out, { recursive: true });
  const width = bodies.length * GAP + 2 * EDGE;
  const outline = [
    { x: -EDGE, z: -EDGE },
    { x: width - EDGE, z: -EDGE },
    { x: width - EDGE, z: EDGE },
    { x: -EDGE, z: EDGE },
  ];
  const cols = Math.ceil(width / 10) + 1;
  const rows = Math.ceil((2 * EDGE) / 10) + 1;
  const views = [
    { position: { x: 0, y: 0, z: 0 }, view: { kind: "terrain", grid: { originX: -EDGE, originZ: -EDGE, cell: 10, cols, rows, heights: new Array<number>(cols * rows).fill(0) } } },
    { position: { x: 0, y: 0, z: 0 }, view: { kind: "ground", surface: "square", outline } },
    // A car's driver's door as listed (`Transform.door`): its cut and its opening seen up (6.12); the patrol car's other (`doorRight`).
    ...bodies.map(([, model, tint, door, doorRight], i) => ({
      position: { x: i * GAP, y: 0, z: 0 },
      view: { kind: "vehicle", model, tint, parked: true },
      ...(door === undefined ? {} : { door }),
      ...(doorRight === undefined ? {} : { doorRight }),
    })),
  ];
  const data = `data:application/json,${encodeURIComponent(JSON.stringify({ attribution: "vehicle shots", views }))}`;
  await page.goto(`/?lublin-preview&kit&clean&fog=0.05${quality}&data=${encodeURIComponent(data)}`);
  type Api = { ready: boolean; setHour(h: number): void; camera(p: Shot["position"], t: Shot["target"]): void; perf(): { frames?: number } };
  await page.waitForFunction(() => (window as unknown as { __lublin?: Api }).__lublin?.ready === true, null, { timeout: 90_000 });
  // The props files come after the kit, a look's close-up once a car of it is near the camera: give them the time to
  // load and the vehicles to take their looks, the camera among them.
  await page.evaluate(() => (window as unknown as { __lublin: Api }).__lublin.camera({ x: 0, y: 2, z: 8 }, { x: 0, y: 1, z: 0 }));
  await page.waitForTimeout(8_000);
  // The bodies' width and length (`VEHICLE_SIZE`).
  const sizes: Record<string, readonly [number, number]> = {
    sedan: [1.82, 4.5],
    hatchback: [1.75, 4.1],
    taxi: [1.82, 4.6],
    van: [1.95, 5],
    delivery: [2.05, 5.8],
    trolleybus: [2.55, 12],
    datsun: [1.63, 4.46],
    "tessen-hover": [2.24, 4.6],
    "cyber-hover": [2.14, 4.7],
  };
  // The hovercars' cabins over their pods (ADR-0116): her hips 1.01 m up in Tessen's patrol car at its hover, 1.0 m in
  // the civilian's, a car's 0.33 m (without it the civilian's shots from the seat stood under its cockpit, 19.12).
  const rises: Record<string, number> = { "tessen-hover": 0.68, "cyber-hover": 0.67 };
  for (const [hour, tag] of [
    [13, "dzien"],
    [23, "noc"],
  ] as const) {
    for (const [i, [name, model]] of bodies.entries()) {
      for (const s of shotsAt(name, i * GAP, sizes[model] ?? [1.9, 5], model !== "trolleybus", rises[model] ?? 0)) {
        await page.evaluate(
          ([h, p, t]) => {
            const api = (window as unknown as { __lublin: Api }).__lublin;
            api.setHour(h);
            api.camera(p, t);
          },
          [hour, s.position, s.target] as const,
        );
        // A few frames for the camera, the light and the cells round it.
        await page.waitForTimeout(2_500);
        await page.screenshot({ path: join(out, `${s.name}-${tag}.png`) });
      }
    }
  }
});
