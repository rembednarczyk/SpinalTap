// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { VEHICLE_MODELS, type VehicleModel } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Mesh, MeshClass, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import type { RenderQuality } from "../src/npr/quality";
import { CityKit } from "../src/renderer/city-kit";
import { GeometrySink, parseCityKit } from "../src/renderer/city-kit-data";
import { type CityProps, mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { FleetTemplates } from "../src/renderer/vehicle-fleet-templates";
import { VehicleViews } from "../src/renderer/vehicle-views";

/**
 * The cars' geometry when the props files come after them (G-2139): what the files do not change is neither made nor laid
 * out again, and the buffers hold to the last number what a city with every file from the start holds.
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const data = parseCityKit(file("city-kit.glb"));
const [vehicles, porsche, carless] = ["vehicle-props.glb", "vehicles/veh-porsche.glb", "market-props.glb"].map((n) => parseCityProps(file(n))) as [CityProps, CityProps, CityProps];

const FLEETS = ["vehicles", "parked"];
const engines: NullEngine[] = [];
afterEach(() => {
  for (const e of engines.splice(0)) e.dispose();
  vi.restoreAllMocks();
});

/** A street of 40 parked and 12 driving cars of every body, and its city's kit. */
const street = (quality: RenderQuality = "high", model?: VehicleModel) => {
  engines.push(new NullEngine());
  const scene = new Scene(engines.at(-1)!);
  const kit = new CityKit(scene, new ToonMaterials(scene), null, data, { labels: false });
  const views = new VehicleViews({ scene, kit: () => kit, glow: null, eye: () => ({ x: 0, z: 0 }), quality, closeUps: null });
  for (let i = 0; i < 52; i++) {
    const view = { kind: "vehicle", model: model ?? VEHICLE_MODELS[i % VEHICLE_MODELS.length]!, tint: Math.imul(i, 2654435761) >>> 0, ...(i >= 12 ? { parked: true as const } : {}) } as const;
    views.spawn(i + 1, view, { position: { x: (i % 8) * 9, y: 0, z: Math.floor(i / 8) * 9 }, yaw: i, pitch: 0, speed: 0 });
  }
  /** The fleets' buffers, by the mesh and the kind; of the triangles those drawn (the list has room for more). */
  const buffers = () =>
    FLEETS.flatMap((name) => {
      const mesh = scene.getMeshByName(name) as Mesh;
      const kinds = ["position", "normal", "uv", "color"].map((kind) => [`${name} ${kind}`, mesh.getVerticesData(kind)!] as const);
      return [...kinds, [`${name} indices`, mesh.getIndices()!.slice(0, mesh.subMeshes[0]!.indexCount)] as const];
    });
  /** The vertices of the close-ups' pools. */
  const near = (): number => scene.meshes.filter((m) => /^(vehicles|parked)-hi-/.test(m.name) && m.isEnabled()).reduce((n, m) => n + m.getTotalVertices(), 0);
  return { kit, views, buffers, near };
};

/** The buffers of one street that are not the other's to the last number, by name. */
const other = (a: ReturnType<typeof street>, b: ReturnType<typeof street>): string[] => {
  const theirs = b.buffers();
  return a.buffers().flatMap(([name, mine], i) => {
    const held = theirs[i]![1];
    return mine.length > 0 && mine.length === held.length && mine.every((x, k) => x === held[k]) ? [] : [name];
  });
};

/** Counts the models put into templates and the buffers laid out from now on. */
const work = () => {
  const models = vi.spyOn(GeometrySink.prototype, "addModel");
  const laid = vi.spyOn(MeshClass.prototype, "setVerticesData");
  return () => {
    const n = [models.mock.calls.length, laid.mock.calls.filter(([kind], i) => kind === "uv" && FLEETS.includes((laid.mock.contexts[i] as Mesh).name)).length];
    models.mockClear();
    laid.mockClear();
    return n;
  };
};

describe("the street's cars when props files come after them (G-2139)", () => {
  it.each(["high", "low"] as const)("at %s: a file without a car in it makes nothing anew, and the cars stay in the buffers as with it from the start", (quality) => {
    const late = street(quality);
    late.kit.setProps(vehicles);
    late.views.update(0);
    const done = work();
    late.kit.setProps(mergeCityProps(vehicles, carless));
    late.views.update(0);
    expect(done()).toEqual([0, 0]);
    const whole = street(quality);
    whole.kit.setProps(mergeCityProps(vehicles, carless));
    whole.views.update(0);
    expect(done()[1]).toBe(2);
    expect(other(late, whole)).toEqual([]);
  });

  it("a look's file that comes late changes the cars that wear it alone, the kit's cars go when any look comes, and all are as with the files from the start", () => {
    const late = street();
    late.views.update(0);
    const done = work();
    late.kit.setProps(vehicles);
    late.views.update(0);
    const [first] = done();
    late.kit.setProps(mergeCityProps(vehicles, porsche));
    late.views.update(0);
    const [then, laid] = done();
    expect(first).toBeGreaterThan(20);
    expect(then).toBeGreaterThan(0);
    expect(then).toBeLessThan(first! / 2);
    expect(laid).toBe(2);
    const whole = street();
    whole.kit.setProps(mergeCityProps(vehicles, porsche));
    whole.views.update(0);
    expect(other(late, whole)).toEqual([]);
  });

  it("the driving and the parked cars of one look and paint share its geometry", () => {
    const { kit, views } = street("high", "taxi");
    kit.setProps(vehicles);
    const done = work();
    views.update(0);
    // The near and the far version of the one look a taxi has, in its one paint.
    expect(done()).toEqual([2, 2]);
  });

  it("a look is made anew when any of its versions is another, and for another kit; the same otherwise", () => {
    const { kit } = street();
    const templates = new FleetTemplates(false);
    const view = { kind: "vehicle", model: "taxi", tint: 5, parked: true } as const;
    const swapped = (name: string): CityProps => ({ ...vehicles, models: new Map([...vehicles.models, [name, { ...(vehicles.models.get(name) ?? vehicles.models.get("veh-koziol")!) }]]) });
    kit.setProps(vehicles);
    const first = templates.of(kit, view);
    kit.setProps({ ...vehicles });
    expect(templates.of(kit, view)).toBe(first);
    for (const version of ["", "-lite", "-far", "-hi"]) {
      kit.setProps(vehicles);
      const was = templates.of(kit, view);
      kit.setProps(swapped(`veh-koziol${version}`));
      expect([version, templates.of(kit, view) === was]).toEqual([version, false]);
    }
    kit.setProps(vehicles);
    const was = templates.of(kit, view);
    const another = street().kit;
    another.setProps(vehicles);
    expect(templates.of(another, view)).not.toBe(was);
  });

  it("the close-ups of a look are another file's as soon as it comes, not the ones built before", () => {
    const { kit, views, near } = street("high", "taxi");
    const hi = (from: string): CityProps => mergeCityProps(vehicles, { ...vehicles, models: new Map([["veh-koziol-hi", { ...vehicles.models.get(from)! }]]) });
    const seen = [hi("veh-koziol"), hi("veh-koziol-far")].map((props) => {
      kit.setProps(props);
      views.update(0);
      return near();
    });
    expect(seen[0]).toBeGreaterThan(0);
    expect(seen[1]).toBeGreaterThan(0);
    expect(seen[1]).toBeLessThan(seen[0]!);
  });

  it("the cars of the Low quality are its lighter ones", () => {
    const vertices = (quality: RenderQuality): number => {
      const { kit, views, buffers } = street(quality);
      kit.setProps(vehicles);
      views.update(0);
      return buffers().reduce((n, [name, of]) => n + (name.endsWith(" position") ? of.length / 3 : 0), 0);
    };
    expect(vertices("low")).toBeLessThan(vertices("high") * 0.9);
  });
});
