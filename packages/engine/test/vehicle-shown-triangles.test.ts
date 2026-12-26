// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Mesh, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { VEHICLE_LOD } from "../src/renderer/vehicle-fleet";
import { VehicleViews } from "../src/renderer/vehicle-views";
import { mirrorCard } from "./fixtures/card-mirror";

/**
 * A fleet's mesh draws the triangles of the versions its cars show and no other (ADR-0079, plan `odchudzanie-miasta` B1): the
 * 648 parked cars of the city drew 1.654 million in each of three passes, 1.648 of them folded into a point. What the card
 * holds is read here, not what the fleet meant to send.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const data = parseCityKit(bytesOf("city-kit.glb"));
const props = ["vehicle-props.glb", "vehicles/veh-koziol-hi.glb"].map((n) => parseCityProps(bytesOf(n))).reduce(mergeCityProps, parseCityProps(bytesOf("city-props.glb")));
const { near: NEAR, draw: DRAW } = VEHICLE_LOD.high;
const at = (x: number, z = 0) => ({ position: { x, y: 0, z }, yaw: 0.3, pitch: 0, speed: 0 });
/** Further from a car's middle than its furthest corner, nearer than the next car's. */
const REACH = 5;

const setup = () => {
  const engine = new NullEngine();
  const card = mirrorCard(engine);
  const scene = new Scene(engine);
  const kit = new CityKit(scene, new ToonMaterials(scene), null, data, { labels: false });
  kit.setProps(props);
  const eye = { x: 0, z: 0 };
  const views = new VehicleViews({ scene, kit: () => kit, glow: null, eye: () => eye, quality: "high" });
  const cars = new Map<number, number>();
  const spawn = (id: number, x: number, parked = true, model: VehicleModel = "sedan") => {
    cars.set(id, x);
    views.spawn(id, { kind: "vehicle", model, tint: 0, ...(parked ? { parked } : {}) }, at(x));
  };
  const meshOf = (name: string) => scene.getMeshByName(name) as Mesh | null;
  /** A frame, then how many triangles the card draws of each car, in the fleet's shared mesh and in its close-ups. */
  const drawn = (name = "parked"): { readonly shared: Record<number, number>; readonly closeUps: Record<number, number>; readonly listed: number } => {
    views.update();
    const count = (meshes: readonly Mesh[]) => {
      const out: Record<number, number> = {};
      for (const mesh of meshes) {
        const p = card.of(mesh, "position");
        const list = card.trianglesOf(mesh);
        for (let i = 0; i < list.length; i += 3) {
          const [a, b, c] = [list[i]! * 3, list[i + 1]! * 3, list[i + 2]! * 3] as const;
          // Folded into a point: on the list, not in the picture.
          if ([0, 1, 2].every((k) => p[a + k] === p[b + k] && p[b + k] === p[c + k])) continue;
          const [id] = [...cars].find(([, x]) => Math.hypot(p[a]! - x, p[a + 2]!) < REACH) ?? [-1];
          out[id] = (out[id] ?? 0) + 1;
        }
      }
      return out;
    };
    const own = meshOf(name);
    const shared = own?.isEnabled() ? [own] : [];
    return { shared: count(shared), closeUps: count(scene.meshes.filter((m) => m.name.startsWith(`${name}-hi-`) && m.isEnabled()) as Mesh[]), listed: shared.reduce((n, m) => n + card.trianglesOf(m).length / 3, 0) };
  };
  return { views, eye, spawn, drawn, meshOf, card, scene, cars };
};
const sum = (of: Record<number, number>) => Object.values(of).reduce((a, b) => a + b, 0);

/** The sedan's triangles in its near and its far version. */
const own = (() => {
  const { spawn, drawn, eye } = setup();
  spawn(1, NEAR - 1);
  const near = drawn().shared[1]!;
  eye.x = -10;
  return { near, far: drawn().shared[1]! };
})();

describe("the triangles of a fleet's shared mesh (ADR-0079 B1)", () => {
  it("are those of the cars shown, each in its version, and of no car past the draw distance", () => {
    expect(own.near).toBeGreaterThan(own.far);
    expect(own.far).toBeGreaterThan(10);
    const { spawn, drawn } = setup();
    for (const [id, x] of [[1, NEAR - 1], [2, NEAR + 7], [3, DRAW - 1], [4, DRAW + 7], [5, DRAW + 400]] as const) spawn(id, x);
    const { shared, closeUps, listed } = drawn();
    expect(shared).toEqual({ 1: own.near, 2: own.far, 3: own.far });
    expect([closeUps, listed]).toEqual([{}, own.near + 2 * own.far]);
  });

  it("follow the player: a car she walks up to turns near, wears its close-up, and turns back behind her", () => {
    const { spawn, drawn, eye, meshOf } = setup();
    spawn(1, 0);
    spawn(2, 400);
    const seen = [];
    for (const x of [-DRAW - 1, -DRAW + 1, -NEAR + 1, -3, NEAR - 1, DRAW - 1, DRAW + 1]) {
      eye.x = x;
      const { shared, closeUps, listed } = drawn();
      expect(listed, `at ${x} nothing folded is on the list`).toBe(sum(shared));
      seen.push([shared[1] ?? 0, (closeUps[1] ?? 0) > own.near]);
      // The second car is 400 m on: in sight only from the last places, far.
      expect(shared[2] ?? 0).toBe(400 - x <= DRAW ? own.far : 0);
    }
    expect(seen).toEqual([[0, false], [own.far, false], [own.near, false], [0, true], [own.near, false], [own.far, false], [0, false]]);
    // Its own mesh costs no draw call where the close-up is all there is to see.
    eye.x = -3;
    drawn();
    expect(meshOf("parked")!.isEnabled()).toBe(false);
  });

  it("a car stolen leaves the parked ones' and joins the driving ones', and the row beside it stays whole", () => {
    const { views, spawn, drawn, eye, cars } = setup();
    eye.x = -60;
    for (let i = 0; i < 4; i++) spawn(i + 1, i * 12);
    const row = { 1: own.near, 2: own.near, 3: own.near, 4: own.far };
    eye.x = 36 - NEAR - 1;
    expect(drawn().shared).toEqual(row);
    views.despawn(2);
    spawn(2, 12, false);
    const { 2: stolen, ...rest } = row;
    expect(drawn().shared).toEqual(rest);
    expect(drawn("vehicles").shared).toEqual({ 2: stolen });
    // She drives it off past the draw distance and back.
    for (const [x, version] of [[600, 0], [-8, own.near], [eye.x + DRAW - 1, own.far]] as const) {
      cars.set(2, x);
      views.move(2, at(x));
      const { shared, listed } = drawn("vehicles");
      expect([shared[2] ?? 0, listed]).toEqual([version, version]);
    }
  });

  it("come back after a save is loaded: other cars in other places, more of them and then fewer", () => {
    const { views, spawn, drawn, cars, meshOf } = setup();
    for (let i = 0; i < 3; i++) spawn(i + 1, 50 + i * 12);
    expect(drawn().shared).toEqual({ 1: own.near, 2: own.near, 3: own.near });
    const load = (ids: readonly number[]) => {
      views.clear();
      cars.clear();
      for (const id of ids) spawn(id, 48 + (id % 100) * 11);
    };
    load(Array.from({ length: 14 }, (_, i) => 100 + i));
    const many = drawn();
    expect(Object.keys(many.shared)).toHaveLength(14);
    expect(many.listed).toBe(sum(many.shared));
    // The sub-mesh reaches over the vertices there are now.
    expect(meshOf("parked")!.subMeshes[0]!.verticesCount).toBe(meshOf("parked")!.getTotalVertices());
    load([200]);
    expect(drawn()).toMatchObject({ shared: { 200: own.near }, listed: own.near });
    load([]);
    expect(drawn().listed).toBe(0);
    load([300]);
    expect(drawn().shared).toEqual({ 300: own.near });
  });

  it("go up only when what is shown changes, into the buffer that is there, with the mesh's sub-mesh and its programs kept", () => {
    const { spawn, drawn, eye, card, meshOf } = setup();
    for (let i = 0; i < 20; i++) spawn(i + 1, i * 12);
    // The first two near, far from her close-ups' reach.
    eye.x = -NEAR + 13;
    drawn();
    const before = { sub: meshOf("parked")!.subMeshes[0], lists: card.lists };
    card.indices = 0;
    drawn();
    expect(card.indices, "standing").toBe(0);
    eye.x += 0.5;
    drawn();
    expect(card.indices, "a step that changes nobody's version").toBe(0);
    eye.x += 12;
    const { listed } = drawn();
    expect(card.indices, "the cars shown now, once").toBe(listed * 3);
    expect({ sub: meshOf("parked")!.subMeshes[0], lists: card.lists }).toEqual(before);
  });

  it("take a longer buffer when more are shown than ever before, once, and go on filling it after", () => {
    const { spawn, drawn, eye, card } = setup();
    for (let i = 0; i < 20; i++) spawn(i + 1, i * 12);
    eye.x = -DRAW + 1;
    expect(drawn().listed).toBe(own.far);
    const before = card.lists;
    // Seventeen in sight, four of them near, none within a close-up's reach.
    eye.x = -NEAR + 44;
    const { shared, listed } = drawn();
    expect(listed).toBe(sum(shared));
    expect(Object.values(shared).filter((n) => n === own.near)).toHaveLength(4);
    expect(Object.values(shared).filter((n) => n === own.far)).toHaveLength(13);
    expect(card.lists).toBe(before + 1);
    eye.x = -DRAW + 1;
    expect(drawn()).toMatchObject({ shared: { 1: own.far }, listed: own.far });
    expect(card.lists).toBe(before + 1);
  });

  it("are sorted by the bounds of the cars shown now", () => {
    const { views, spawn, eye, meshOf } = setup();
    spawn(1, NEAR - 1);
    spawn(2, DRAW + 7);
    views.update();
    const [mesh, reach] = [meshOf("parked")!, () => meshOf("parked")!.subMeshes[0]!.getBoundingInfo().boundingBox.maximumWorld.x];
    expect(reach()).toBeLessThan(DRAW);
    eye.x = 10;
    views.update();
    expect(reach()).toBeGreaterThan(DRAW + 7);
    expect(reach()).toBe(mesh.getBoundingInfo().boundingBox.maximumWorld.x);
  });
});
