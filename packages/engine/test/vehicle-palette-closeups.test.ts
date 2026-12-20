// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import {
  type VehicleModel,
  driverSeat,
  hoverSpec,
  vehicleSpec,
} from "@seki/core";
import { describe, expect, it } from "vitest";
import { parseCityKit, swatchUv } from "../src/renderer/city-kit-data";
import { parseCityProps } from "../src/renderer/city-props";
import { closeUpTemplate } from "../src/renderer/vehicle-models";
import { facesAt } from "./seat-cabins";
import {
  type GlassKind,
  glbExtras,
  openRays,
  seatFaults,
  throughGlass,
  wallRays,
  windowHits,
} from "./vehicle-probes";

/**
 * The close-ups of ADR-0131 stage 2 on the kit's palette: the trolleybus's (`tools/city_vehicle_trolleybus_inside.py`)
 * and the civilian hovercar's (`tools/city_vehicle_cyber_cabin.py`), each its near version and an inside built by the
 * tool. Before them neither had a close-up, and behind their panes the street would see the body's paint from inside
 * once the glass is clear (stage 3b): the trolleybus's near version 481 rays of the probe, a hollow box.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(
    new URL(`../../app/public/city/${name}`, import.meta.url),
  );
  return b.buffer.slice(
    b.byteOffset,
    b.byteOffset + b.byteLength,
  ) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));

const LOOKS: readonly {
  readonly look: string;
  readonly model: VehicleModel;
  readonly near: string;
}[] = [
  { look: "veh-trolleybus", model: "trolleybus", near: "vehicle-props.glb" },
  { look: "veh-cyber", model: "cyber-hover", near: "vehicles/veh-cyber.glb" },
];

/**
 * The near version's triangles left out of the close-up: the hovercar's chassis in its cockpit over the built floor (its
 * rails and its tub's bottom, `CHASSIS` of the tool). Her hips stood 0.1 m over the rails (verifier of 19.12, G-1557).
 */
const CUT: Readonly<Record<string, number>> = {
  "veh-trolleybus": 0,
  "veh-cyber": 45,
};
/** The hovercar's built floor's top (`CYBER_CABIN` of the tool), in its file. */
const FLOOR = 0.81;

const closeUp = (look: string, model: VehicleModel) => {
  const bytes = bytesOf(`vehicles/${look}-hi.glb`);
  const extras = glbExtras(bytes, `${look}-hi`);
  // Its panes together since ADR-0131 stage 3a ({first, count} of its indices), as [first triangle, count].
  const glass = (extras.glass ?? { first: 0, count: 0 }) as { first: number; count: number };
  const panes: [number, number][] = glass.count > 0 ? [[glass.first / 3, glass.count / 3]] : [];
  const [first, count] = (extras.inside ?? [0, 0]) as [number, number];
  /** Its panes, its inside (the tool's), the rest the body's (the near version's, the trolleybus's gear after them). */
  const kind = (i: number): GlassKind =>
    panes.some(([a, n]) => i >= a && i < a + n)
      ? "glass"
      : i >= first && i < first + count
        ? "inside"
        : "body";
  return {
    template: closeUpTemplate(
      kit,
      parseCityProps(bytes),
      `${look}-hi`,
      model,
      0,
    )!,
    panes,
    first,
    count,
    kind,
  };
};

describe("the trolleybus's and the civilian hovercar's close-ups (ADR-0131 stage 2)", () => {
  it.each(LOOKS)(
    "makes the $look's close-up of its near version and an inside after it",
    ({ look, near }) => {
      const { first, count, panes } = closeUp(
        look,
        look === "veh-trolleybus" ? "trolleybus" : "cyber-hover",
      );
      const nearModel = parseCityProps(bytesOf(near)).models.get(look)!;
      expect(nearModel.closeUp).toBe(`${look}-hi`);
      // The near version's triangles first (but the hovercar's chassis in its cockpit, `CUT`), the inside's after them;
      // its panes among the near version's, last of them (ADR-0131 stage 3a).
      expect(first).toBe(nearModel.indices.length / 3 - CUT[look]!);
      expect(count).toBeGreaterThan(500);
      expect(panes.length).toBeGreaterThan(0);
      expect(Math.max(...panes.map(([a, n]) => a + n))).toBe(first);
    },
  );

  // ADR-0131 pt 5: a plain inside, some 1000 triangles at most (its glass 85% dark on the move).
  it("keeps the trolleybus's inside within 1000 triangles", () => {
    expect(closeUp("veh-trolleybus", "trolleybus").count).toBeLessThanOrEqual(
      1000,
    );
  });

  // G-1557: the seat's room as a car's, her floor 0.19 m and her cushion 0.145 m under her hips (1.0 m); the chassis'
  // rails (0.9 m) and the tub's bottom (to 0.93 m under her hips) stood through her and her cushion (0.89 m).
  it("seats the driver in the civilian hovercar: the floor under her, the cushion under her hips, nothing through her up to her chest, the roof over her head", () => {
    expect(
      seatFaults(
        closeUp("veh-cyber", "cyber-hover").template,
        driverSeat({
          ...vehicleSpec("cyber-hover"),
          hips: hoverSpec("cyber-hover")!.hips,
        }),
      ),
    ).toEqual([]);
  });

  // G-1624: 16 of the probe's 48 rays from her eye went out of the cabin, 12 up through the canopy (0.25 m over her eye,
  // its faces turned out alone) and 4 down and out through the tub's side at 1.3-1.4 m.
  it("closes the civilian hovercar's cabin round the driver's eye: a face turned to her on every ray", () => {
    expect(
      openRays(
        closeUp("veh-cyber", "cyber-hover").template,
        driverSeat({
          ...vehicleSpec("cyber-hover"),
          hips: hoverSpec("cyber-hover")!.hips,
        }),
      ),
    ).toEqual([]);
  });

  // G-1627: looking round her (-10..20 degrees), 26 of the probe's 48 rays went out through the canopy's painted frame
  // (its sides at 1.45-1.8 m, between the tub's lining and the roof's) and the shell behind her past 1.0 m (the engine's
  // deck, its gloss and its fins to 1.9 m); through its panes the street stays (stage 3 of ADR-0131).
  it("closes the civilian hovercar's cabin round the driver's eye looking level: only its panes open to the street", () => {
    const { template, kind } = closeUp("veh-cyber", "cyber-hover");
    expect(
      wallRays(
        template,
        driverSeat({
          ...vehicleSpec("cyber-hover"),
          hips: hoverSpec("cyber-hover")!.hips,
        }),
        kind,
      ),
    ).toEqual([]);
  });

  // G-1635: the probe looks along every ray through her panes: no part of the cabin turned to her before the glass.
  // G-1636 (the user's decision of 19.12): her side window at her eye, the canopy's flank glazed. Before it her panes
  // were over her (24 of the probe's rays, none -10..20 degrees: a sedan's window met the flank's paint, lined), now
  // 348, 193 of them looking level.
  it("gives the civilian hovercar's driver a side window at her eye, clear from her seat, and finds a lining laid over it", () => {
    const { template, kind, panes } = closeUp("veh-cyber", "cyber-hover");
    const seat = driverSeat({
      ...vehicleSpec("cyber-hover"),
      hips: hoverSpec("cyber-hover")!.hips,
    });
    // Glass where the probe takes it for glass: every pane on the dark glass's swatch (the flanks paint on the near version).
    const [gu, gv] = swatchUv(kit, "glass-dark");
    const uv = (v: number) => [template.uvs[v * 2]!, template.uvs[v * 2 + 1]!];
    const painted = panes
      .flatMap(([a, n]) => Array.from({ length: n }, (_, k) => a + k))
      .filter((i) =>
        [0, 1, 2].some((c) => {
          const [u, w] = uv(template.indices[i * 3 + c]!);
          return Math.abs(u! - gu) > 1e-4 || Math.abs(w! - gv) > 1e-4;
        }),
      );
    expect(painted).toEqual([]);
    expect(windowHits(template, seat)).toEqual([]);
    expect(windowHits(template, seat, kind)).toEqual([]);
    // A sheet of the cabin's 15 cm off her eye at her side, turned to her: in the way of every ray through her panes.
    const [sx, y, n, f] = [
      Math.sign(seat.x),
      seat.y - 0.33 + 0.95,
      template.positions.length / 3,
      template.indices.length / 3,
    ];
    const x = seat.x + sx * 0.15;
    const lined = {
      ...template,
      positions: new Float32Array([
        ...template.positions,
        x,
        y - 1,
        seat.z - 2,
        x,
        y + 1,
        seat.z - 2,
        x,
        y + 1,
        seat.z + 2,
        x,
        y - 1,
        seat.z + 2,
      ]),
      normals: new Float32Array([
        ...template.normals,
        ...[0, 1, 2, 3].flatMap(() => [-sx, 0, 0]),
      ]),
      indices: new Uint32Array([
        ...template.indices,
        n,
        n + 1,
        n + 2,
        n,
        n + 2,
        n + 3,
      ]),
    };
    const through = windowHits(lined, seat, (i) =>
      i >= f ? "inside" : kind(i),
    );
    expect(through.length).toBeGreaterThan(300);
    expect(
      through.filter((r) => Math.abs(Number(r.split("/")[1]) - 5) <= 15).length,
    ).toBeGreaterThan(150);
  });

  // G-1643: ahead of her the canopy's dome was paint on the near version, lined on the close-up after G-1627 (the shell's
  // box from 1.45 m): a dark sheet over the dashboard, 18 of the probe's 21 rays ahead through the body. Now glass.
  it("gives the civilian hovercar's driver a windscreen over the dashboard, and finds it painted over", () => {
    const { template, kind } = closeUp("veh-cyber", "cyber-hover");
    const seat = driverSeat({
      ...vehicleSpec("cyber-hover"),
      hips: hoverSpec("cyber-hover")!.hips,
    });
    const ahead = windowHits(template, seat, kind).filter((r) =>
      r.endsWith("ahead"),
    );
    expect(ahead).toEqual([]);
    // Its panes turned ahead (their corners' normals' z over 0.35 of their length) painted again: the probe sees the body.
    const N = template.normals;
    const forward = (i: number) => {
      const n = [0, 1, 2].map((d) =>
        [0, 1, 2].reduce(
          (sum, c) => sum + N[template.indices[i * 3 + c]! * 3 + d]!,
          0,
        ),
      );
      return n[2]! / Math.hypot(...n) > 0.35;
    };
    const painted = windowHits(template, seat, (i) =>
      kind(i) === "glass" && forward(i) ? "body" : kind(i),
    ).filter((r) => r.endsWith("ahead"));
    expect(painted.length).toBeGreaterThanOrEqual(15);
  });

  // Verifier of 19.12: the cut went past the sheet under the floor (its rails 0.81 m behind the bulkhead to 1.09 m ahead of
  // the firewall, the tub's bottom to 0.9 m out), with nothing of the body under some of its faces facing the road.
  it("closes the civilian hovercar from under where its chassis was cut: a face facing the road under every cut face", () => {
    const [near, hi] = [
      parseCityProps(bytesOf("vehicles/veh-cyber.glb")).models.get(
        "veh-cyber",
      )!,
      parseCityProps(bytesOf("vehicles/veh-cyber-hi.glb")).models.get(
        "veh-cyber-hi",
      )!,
    ];
    const corners = (m: typeof near, i: number) =>
      [0, 1, 2].map((k) =>
        [0, 1, 2].map((a) => m.positions[m.indices[i + k]! * 3 + a]!),
      );
    const first = closeUp("veh-cyber", "cyber-hover").first;
    const kept = new Set(
      Array.from({ length: first }, (_, t) => corners(hi, t * 3).join()),
    );
    const cut = Array.from({ length: near.indices.length / 3 }, (_, t) =>
      corners(near, t * 3),
    ).filter((c) => !kept.has(c.join()));
    expect(cut.length).toBe(CUT["veh-cyber"]);
    const open: string[] = [];
    for (const [a, b, c] of cut) {
      for (const [s, r] of [
        [0.2, 0.2],
        [0.6, 0.2],
        [0.2, 0.6],
        [0.05, 0.05],
        [0.9, 0.05],
        [0.05, 0.9],
      ] as const) {
        const [x, y, z] = [0, 1, 2].map(
          (k) => a![k]! * (1 - s - r) + b![k]! * s + c![k]! * r,
        ) as [number, number, number];
        // Seen from under it: a face facing down under the point or under the built floor's top (its sheet 2 mm under it).
        if (!facesAt(hi, x, z).some((f) => !f.up && f.y < Math.max(y, FLOOR)))
          open.push(`${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`);
      }
    }
    expect(open).toEqual([]);
  });

  // ADR-0131's gate for its clear glass (stage 3b): no hole in the inside behind a pane.
  it.each(LOOKS)(
    "shows the inside through every pane of the $look's close-up from the street, never the paint from inside",
    ({ look, model }) => {
      const { template, kind } = closeUp(look, model);
      expect(throughGlass(template, kind)).toEqual([]);
    },
  );
});
