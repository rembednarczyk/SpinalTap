// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { VEHICLE_SIZE, driverSeat, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps, triangleCount } from "../src/renderer/city-props";
import { type VehicleTemplate, closeUpTemplate, vehicleTemplates } from "../src/renderer/vehicle-models";
import { CloseUpFiles } from "../src/renderer/vehicle-closeup-files";
import { CLOSE_UP_IDLE } from "../src/renderer/vehicle-closeup-pools";
import { VEHICLE_VARIANTS, pickVariant } from "../src/renderer/vehicle-variants";
import { LOOK_MARGIN, chooseLook } from "../src/renderer/vehicle-fleet-looks";
import { VehicleViews } from "../src/renderer/vehicle-views";

/**
 * The looks with files of their own (ADR-0058, user's decision of 4.12 "option 3"): `city/vehicles/<look>.glb`
 * (near, phone, far on the props' palette) and `<look>-hi.glb` (the close-up on its own skin, with its seat's
 * room, door and wheels) loaded when a car of the look comes near; a pool of close-ups per look, the places
 * shared; a car taken keeps its look's close-up. The first: Lionsharp Studios' Porsche 911 930 Turbo.
 */

const bytesOf = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kit = parseCityKit(bytesOf("city-kit.glb"));
const vehicleProps = parseCityProps(bytesOf("vehicle-props.glb"));
const porscheBytes = bytesOf("vehicles/veh-porsche.glb");
const porscheHiBytes = bytesOf("vehicles/veh-porsche-hi.glb");
const porsche = parseCityProps(porscheBytes);
const porscheHi = parseCityProps(porscheHiBytes);
const props = mergeCityProps(mergeCityProps(parseCityProps(bytesOf("city-props.glb")), vehicleProps), porsche);
const has = (k: string): boolean => kit.models.has(k) || props.models.has(k);
/** The close-up files as the browser would fetch them, off the disk. */
const closeUps = { url: (name: string) => `vehicles/${name}.glb`, fetch: (url: string) => Promise.resolve(bytesOf(url)) };
const at = (x: number, z: number) => ({ position: { x, y: 0, z }, yaw: 0, pitch: 0, speed: 0 });
/** Seeds of a sedan in each look, in turn. */
const seedsOf = (look: string, n: number): number[] => {
  const out: number[] = [];
  for (let i = 0; out.length < n; i++) if (pickVariant("sedan", i, has)?.key === look) out.push(i);
  return out;
};

/** A template's surfaces over (x, z) of its frame (the simulation's: the driver's seat is `driverSeat`), lowest first. */
const surfacesAt = (t: VehicleTemplate, x: number, z: number): number[] => {
  const [P, I] = [t.positions, t.indices];
  const ys: number[] = [];
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i]!, I[i + 1]!, I[i + 2]!].map((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!] as const);
    const d = (b![0] - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (b![2] - a![2]);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((x - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (z - a![2])) / d;
    const w = ((b![0] - a![0]) * (z - a![2]) - (x - a![0]) * (b![2] - a![2])) / d;
    if (u >= 0 && w >= 0 && u + w <= 1) ys.push(a![1] + u * (b![1] - a![1]) + w * (c![1] - a![1]));
  }
  return ys.sort((p, q) => p - q);
};

/**
 * Whether a ray from `o` along `d` meets a triangle of the template turned to it (its corners' normals against the
 * ray) within 2.5 m: what the renderer, culling back faces, draws there (Möller-Trumbore).
 */
const seesFace = (t: VehicleTemplate, o: readonly number[], d: readonly number[]): boolean => {
  const [P, N, I] = [t.positions, t.normals, t.indices];
  const v = (i: number) => [P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!];
  const sub = (a: number[], b: readonly number[]) => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
  const cross = (a: readonly number[], b: readonly number[]) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
  const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i]!, I[i + 1]!, I[i + 2]!];
    const facing = [a, b, c].reduce((s, k) => s + N[k * 3]! * d[0]! + N[k * 3 + 1]! * d[1]! + N[k * 3 + 2]! * d[2]!, 0);
    if (facing >= 0) continue;
    const [p0, e1, e2] = [v(a), sub(v(b), v(a)), sub(v(c), v(a))];
    const p = cross(d, e2);
    const det = dot(e1, p);
    if (Math.abs(det) < 1e-12) continue;
    const s = sub([...o], p0);
    const u = dot(s, p) / det;
    const q = cross(s, e1);
    const w = dot(d, q) / det;
    const dist = dot(e2, q) / det;
    if (u >= 0 && w >= 0 && u + w <= 1 && dist > 0 && dist < 2.5) return true;
  }
  return false;
};

describe("the Porsche 930's files (4.12)", () => {
  it("is on the props' palette with its near, phone and far versions fitted to the hatchback's body, light and credited", () => {
    expect(porsche.swatches).toEqual(vehicleProps.swatches);
    const size = VEHICLE_SIZE.hatchback;
    for (const [k, cap] of [["veh-porsche", 2500], ["veh-porsche-lite", 350], ["veh-porsche-far", 200]] as const) {
      const m = porsche.models.get(k)!;
      expect(m, k).toBeDefined();
      expect(triangleCount(m), k).toBeLessThanOrEqual(cap);
      expect(m.size.x, k).toBeCloseTo(size.width, 2);
      expect(m.size.z, k).toBeCloseTo(size.length, 2);
      // As low as the real car (1.31 m on 4.29 m): its height in proportion to its length, under the body's.
      expect(m.size.y, k).toBeGreaterThan(1.1);
      expect(m.size.y, k).toBeLessThanOrEqual(size.height);
    }
    expect(porsche.models.get("veh-porsche")!.closeUp).toBe("veh-porsche-hi");
    // Its file comes with the props; its close-up's (its skin, 1024 texels square) only near one.
    expect(porscheBytes.byteLength).toBeLessThan(256 * 1024);
    expect(porscheHiBytes.byteLength).toBeLessThan(800 * 1024);
    for (const b of [porscheBytes, porscheHiBytes]) {
      const json = new TextDecoder().decode(new Uint8Array(b, 20, new DataView(b, 12, 4).getUint32(0, true)));
      expect(json).toContain('"credit":"sketchfab-porsche-911-930-turbo"');
    }
  });

  it("has a close-up of some 2.5 thousand triangles on its own skin, its four wheels on the ground and its driver's door", () => {
    const hi = porscheHi.models.get("veh-porsche-hi")!;
    // The decision of 4.12: some 2500 triangles (the sports car's is whole, 11.4 thousand).
    expect(triangleCount(hi)).toBeGreaterThan(2000);
    expect(triangleCount(hi)).toBeLessThanOrEqual(3000);
    expect(hi.skin).toBe("veh-porsche");
    expect(porscheHi.skins?.get("veh-porsche")?.color.length).toBeGreaterThan(100_000);
    expect(new Set(Array.from(hi.uvs, (u) => Math.round(u * 1000))).size).toBeGreaterThan(300);
    expect(hi.wheels).toHaveLength(4);
    const t = closeUpTemplate(kit, porscheHi, "veh-porsche-hi", "hatchback", 0)!;
    expect(t.wheels).toHaveLength(4);
    for (const w of t.wheels!) {
      expect(w.axle.y - w.ry, "on the ground").toBeLessThan(0.02);
      // Round, straight ahead (the source's front wheels steered, rebuilt in their arches).
      expect(w.rz / w.ry).toBeCloseTo(1, 1);
    }
    // Front and rear axles apart as the 930's (2.27 m on 4.29 m), left and right alike.
    const zs = t.wheels!.map((w) => w.axle.z).sort((a, b) => a - b);
    expect(zs[3]! - zs[0]!).toBeGreaterThan(2.0);
    expect(Math.abs(t.wheels![0]!.axle.x + t.wheels![1]!.axle.x)).toBeLessThan(0.02);
    expect(t.door).toBeDefined();
    expect(t.door!.count).toBeGreaterThan(50);
  });

  it("seats the driver where the simulation does: the floor 0.1 m over the road under her, her seat under her hips, no part up to her chest, the roof over her head", () => {
    const t = closeUpTemplate(kit, porscheHi, "veh-porsche-hi", "hatchback", 0)!;
    const seat = driverSeat(vehicleSpec("hatchback"));
    // Measured at her hips and round them (a hand's breadth each way): 0.12 m of floor, the seat's cushion under
    // her (8 cm under her hips at most), nothing over it up to 0.85 m.
    for (const [dx, dz] of [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.15], [0, -0.15]] as const) {
      const ys = surfacesAt(t, seat.x + dx, seat.z + dz);
      expect(ys[0], `floor at ${dx},${dz}`).toBeLessThan(seat.y - 0.15);
      expect(ys[0]).toBeGreaterThan(0.05);
      expect(ys.filter((y) => y > seat.y - 0.08 && y < 0.85), `room at ${dx},${dz}`).toEqual([]);
    }
    expect(surfacesAt(t, seat.x, seat.z).filter((y) => y > 0.15 && y <= seat.y - 0.08).length, "the cushion").toBeGreaterThan(0);
    // Its roof over her: from 1.1 m up, over her head and a little behind.
    const roof = [0.05, -0.1].map((dz) => surfacesAt(t, seat.x, seat.z + dz).filter((y) => y > 0.85));
    for (const r of roof) expect(r[0]).toBeGreaterThan(1.05);
  });

  it("closes its cabin: from the driver's eye, down all round and up, a face turned to her (the road never through the floor)", () => {
    const t = closeUpTemplate(kit, porscheHi, "veh-porsche-hi", "hatchback", 0)!;
    const seat = driverSeat(vehicleSpec("hatchback"));
    const eye = [seat.x, 0.95, seat.z - 0.3] as const;
    const open: string[] = [];
    for (let az = 0; az < 360; az += 30) {
      for (const el of [-25, -45, -70, 80]) {
        const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
        if (!seesFace(t, eye, [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)])) open.push(`${az}/${el}`);
      }
    }
    expect(open, "rays out of the cabin with no face turned to the eye").toEqual([]);
  });

  it("lines its own door, so that its window is clear from the seat (the engine's copy of it showed a black slab)", () => {
    const hi = porscheHi.models.get("veh-porsche-hi")!;
    expect(hi.doorLined).toBe(true);
    const t = closeUpTemplate(kit, porscheHi, "veh-porsche-hi", "hatchback", 0)!;
    const seat = driverSeat(vehicleSpec("hatchback"));
    const eye = [seat.x, 0.95, seat.z] as const;
    // Out through the driver's window (her side, -x), from its rear to its front: the street, no face.
    for (const [dy, dz] of [[0.15, 0.6], [0.2, 1.0], [0.1, 1.4]] as const) {
      const l = Math.hypot(1, dy, dz);
      expect(seesFace(t, eye, [Math.sign(seat.x) / l, dy / l, dz / l]), `${dy}/${dz}`).toBe(false);
    }
    // As the file has it: no inside added by the engine (`solidDoor`).
    expect(t.door!.count).toBe(hi.door![1]);
  });
});

describe("the looks' close-ups in files of their own (4.12)", () => {
  it("picks the Porsche on the sedan and the hatchback once its file is in, the sports car on the others", () => {
    for (const model of ["sedan", "hatchback"] as const) expect(VEHICLE_VARIANTS[model].map((v) => v.key)).toEqual(["veh-cyber", "veh-porsche"]);
    const withoutIt = (k: string) => kit.models.has(k) || vehicleProps.models.has(k);
    for (let i = 0; i < 50; i++) expect(pickVariant("sedan", i, withoutIt)?.key).toBe("veh-cyber");
    const pair = vehicleTemplates(kit, "hatchback", 0, { props: { data: props, uvs: [] }, variant: { key: "veh-porsche", weight: 1 } });
    // Its close-up is not at hand: the name of its file instead.
    expect(pair?.high).toBeUndefined();
    expect(pair?.closeUp).toBe("veh-porsche-hi");
    expect(vehicleTemplates(kit, "hatchback", 0, { props: { data: props, uvs: [] }, variant: { key: "veh-porsche", weight: 1 }, lite: true })?.closeUp).toBeUndefined();
  });

  it("loads a file at its first ask, lets it go with its last user, and does not ask again for one that failed", async () => {
    const asked: string[] = [];
    let fail = false;
    const gone: string[] = [];
    const files = new CloseUpFiles(
      (n) => n,
      (n) => gone.push(n),
      (url) => {
        asked.push(url);
        return fail ? Promise.reject(new Error("404")) : Promise.resolve(porscheHiBytes);
      },
    );
    const [a, b] = [{}, {}];
    expect(files.get("veh-porsche-hi", a)).toBeNull();
    expect(files.get("veh-porsche-hi", b)).toBeNull();
    await files.settled();
    expect(asked).toEqual(["veh-porsche-hi"]);
    expect(files.get("veh-porsche-hi", a)?.models.has("veh-porsche-hi")).toBe(true);
    files.release("veh-porsche-hi", a);
    expect(files.loaded).toEqual(["veh-porsche-hi"]);
    files.release("veh-porsche-hi", b);
    expect(files.loaded).toEqual([]);
    expect(gone).toEqual(["veh-porsche-hi"]);
    fail = true;
    expect(files.get("veh-porsche-hi", a)).toBeNull();
    await files.settled();
    expect(files.get("veh-porsche-hi", a)).toBeNull();
    files.release("veh-porsche-hi", a);
    expect(files.get("veh-porsche-hi", a)).toBeNull();
    expect(asked).toEqual(["veh-porsche-hi", "veh-porsche-hi"]);
  });

  const scene = () => {
    const s = new Scene(new NullEngine());
    const city = new CityKit(s, new ToonMaterials(s), null, kit, { labels: false });
    city.setProps(props);
    return { scene: s, city };
  };

  it("wears each look's close-up in its own pool on its own skin, the nearest's look only (one pool drawn), the file's loaded when the first of the look comes near", async () => {
    const { scene: s, city } = scene();
    const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps });
    const [p, c] = [seedsOf("veh-porsche", 8), seedsOf("veh-cyber", 8)];
    // Sixteen parked sedans, the looks in turn, 2 m apart from 4 m off the eye.
    for (let i = 0; i < 16; i++) views.spawn(i + 1, { kind: "vehicle", model: "sedan", tint: (i % 2 ? c : p)[i >> 1]!, parked: true }, at(0, 4 + i * 2));
    views.update();
    // The nearest (a Porsche) waits in its near version while its file comes: the sports cars wear theirs, all eight.
    expect(views.stats.closeUpLooks).toEqual(["veh-cyber"]);
    expect(views.stats.high).toBe(8);
    expect(views.closeUpFiles!.loaded).toEqual([]);
    await views.closeUpFiles!.settled();
    views.update();
    // Its file in, the nearest's look takes the places: the eight Porsches, the sports cars back in their near
    // versions. One pool drawn, one draw call more than the fleet's (the car park P-2's budget, PR #1347).
    expect(views.stats.closeUpLooks).toEqual(["veh-cyber", "veh-porsche"]);
    expect(views.stats.high).toBe(8);
    expect(views.stats.meshes).toBe(2);
    expect(s.getMeshByName("parked-hi-veh-cyber")!.isEnabled()).toBe(false);
    // Each pool on its look's skin.
    const [mp, mc] = [views.closeUpMaterial("veh-porsche", false)!, views.closeUpMaterial("veh-cyber", false)!];
    expect(mp).not.toBe(mc);
    expect(s.getMeshByName("parked-hi-veh-porsche")!.material).toBe(mp);
    expect(s.getMeshByName("parked-hi-veh-cyber")!.material).toBe(city.skinMaterial("veh-cyber"));
    expect(views.stats.closeUpBytes).toBeGreaterThan(0);
  });

  it("keeps a taken Porsche in its close-up and skin at the wheel and left standing, and lets its file go once no car of it is near", async () => {
    const { scene: s, city } = scene();
    const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps });
    const tint = seedsOf("veh-porsche", 1)[0]!;
    views.spawn(1, { kind: "vehicle", model: "hatchback", tint, parked: true }, at(0, 5));
    views.update();
    await views.closeUpFiles!.settled();
    views.update(1 / 60);
    const skin = views.closeUpMaterial("veh-porsche", false)!;
    expect(skin).not.toBeNull();
    // Broken into: the parked car goes, hers comes in its place, same body and seed; she drives off and leaves it.
    views.despawn(1);
    views.spawn(2, { kind: "vehicle", model: "hatchback", tint }, at(0, 5));
    views.update(1 / 60);
    expect(views.stats.high).toBe(1);
    expect(views.closeUpMaterial("veh-porsche", true)).toBe(skin);
    expect(s.getMeshByName("vehicles-hi-veh-porsche")!.material).toBe(skin);
    views.move(2, at(3, 20));
    views.update(1 / 60);
    expect(views.closeUpMaterial("veh-porsche", true)).toBe(skin);
    // The parked fleet's pool goes after a while with none of the look in it; the driving one's file stays.
    for (let i = 0; i < CLOSE_UP_IDLE + 2; i++) views.update(1);
    expect(views.closeUpMaterial("veh-porsche", false)).toBeNull();
    expect(views.closeUpFiles!.loaded).toEqual(["veh-porsche-hi"]);
    // Gone from the street: its pool, its file and its skin go too.
    views.despawn(2);
    for (let i = 0; i < 2 * CLOSE_UP_IDLE + 2; i++) views.update(1);
    expect(views.stats.closeUpLooks).toEqual([]);
    expect(views.closeUpFiles!.loaded).toEqual([]);
    expect(s.getMeshByName("vehicles-hi-veh-porsche")).toBeNull();
    expect(s.materials.includes(skin)).toBe(false);
  });

  it("wears no close-up on phones and loads no file there", async () => {
    const { scene: s, city } = scene();
    const asked: string[] = [];
    const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "low", closeUps: { url: (n) => n, fetch: (u) => (asked.push(u), Promise.resolve(porscheHiBytes)) } });
    for (const [i, tint] of seedsOf("veh-porsche", 4).entries()) views.spawn(i + 1, { kind: "vehicle", model: "sedan", tint, parked: true }, at(0, 4 + i * 2));
    views.update();
    await views.closeUpFiles!.settled();
    views.update();
    expect(asked).toEqual([]);
    expect(views.stats).toMatchObject({ high: 0, meshes: 1, closeUpLooks: [] });
  });

  it("keeps the chased car's close-up, its door and wheels, when a car of another look passes nearer the camera", async () => {
    // The verifier's probe of PR #1347: her Porsche 6.2 m ahead of the chase camera, its door half up, a
    // taxi (the sports car) passing 3.5 m off the camera.
    const { scene: s, city } = scene();
    const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps });
    views.spawn(1, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-porsche", 1)[0]! }, { ...at(0, 6.2), door: 0.5 });
    views.update(1 / 60);
    await views.closeUpFiles!.settled();
    views.update(1 / 60);
    expect(s.getMeshByName("vehicles-hi-veh-porsche")?.isEnabled()).toBe(true);
    views.spawn(2, { kind: "vehicle", model: "taxi", tint: 0 }, at(3.5, 0));
    for (let i = 0; i < 3; i++) views.update(1 / 60);
    expect(s.getMeshByName("vehicles-hi-veh-porsche")?.isEnabled(), "her Porsche keeps its close-up").toBe(true);
    expect(s.getMeshByName("vehicles-hi-veh-cyber")?.isEnabled() ?? false, "one pool drawn").toBe(false);
    expect(views.stats).toMatchObject({ high: 1, meshes: 2 });
  });

  // The verifier's probe of PR #1347, round 3: her other cars are simulated as hers are (wheels), and are
  // cars as any other; only the one the camera chases, or the one whose door moves, comes first.
  const wheels = [0, 1, 2, 3].map(() => ({ rolled: 0, steer: 0.2, lift: 0 }));
  const twoCars = async (chase: { x: number; z: number } | null, porsche: object, sports: object, fetch = closeUps.fetch) => {
    const { scene: s, city } = scene();
    const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps: { ...closeUps, fetch }, chase: () => chase });
    views.spawn(1, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-porsche", 1)[0]! }, { ...at(0, 0), ...porsche });
    views.spawn(2, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-cyber", 1)[0]! }, { ...at(0, 0), ...sports });
    views.update(1 / 60);
    await views.closeUpFiles!.settled();
    for (let i = 0; i < 3; i++) views.update(1 / 60);
    return { s, views, worn: ["veh-porsche", "veh-cyber"].filter((l) => s.getMeshByName(`vehicles-hi-${l}`)?.isEnabled()) };
  };

  it("gives the close-up to the car the camera chases, not to another of hers nearer the camera", async () => {
    const { worn } = await twoCars({ x: 0, z: 6.2 }, { ...at(0, 6.2), wheels }, { ...at(2.5, 1.5), wheels });
    expect(worn).toEqual(["veh-porsche"]);
  });

  it("gives the close-up to the car she gets into (its door moving), not to another of hers nearer the camera", async () => {
    const { worn } = await twoCars(null, { ...at(0, 4), wheels, door: 0.5 }, { ...at(2.2, 2), wheels });
    expect(worn).toEqual(["veh-porsche"]);
  });

  it("does not give the close-up to her car left far off over a street car near the camera", async () => {
    const { worn } = await twoCars(null, at(0, 4), { ...at(0, 40), wheels });
    expect(worn).toEqual(["veh-porsche"]);
  });

  it("gives the close-up to a car behind the nearest whose look's file failed to load", async () => {
    const offline = (url: string) => (url.includes("veh-porsche") ? Promise.reject(new Error("offline")) : closeUps.fetch(url));
    const { s, views } = await twoCars(null, at(0, 3), at(0, 6), offline);
    views.spawn(3, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-porsche", 2)[1]! }, at(0, 4));
    for (let i = 0; i < 3; i++) views.update(1 / 60);
    expect(s.getMeshByName("vehicles-hi-veh-cyber")?.isEnabled(), "the sports car 6 m off, behind two Porsches 3 and 4 m off").toBe(true);
    expect(views.stats.high).toBe(1);
  });

  it("keeps the parked cars' look until another is nearer by a margin, not swapping the pool at every step", async () => {
    const { scene: s, city } = scene();
    let eye = { x: -4, z: 0 };
    const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => eye, quality: "high", closeUps });
    // A Porsche and a sports car parked 4 m apart across the eye's way.
    views.spawn(1, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-porsche", 1)[0]!, parked: true }, at(-2, 4));
    views.spawn(2, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-cyber", 1)[0]!, parked: true }, at(2, 4));
    views.update(1 / 60);
    await views.closeUpFiles!.settled();
    views.update(1 / 60);
    const worn = () => ["veh-porsche", "veh-cyber"].filter((l) => s.getMeshByName(`parked-hi-${l}`)?.isEnabled());
    expect(worn()).toEqual(["veh-porsche"]);
    // Stepping to and fro across the middle: the sports car nearer, but by less than the margin; the Porsche's stay.
    for (const x of [0, 0.5, -0.5, 0.8, 0]) {
      eye = { x, z: 0 };
      views.update(1 / 60);
      expect(worn(), `eye at ${x}`).toEqual(["veh-porsche"]);
    }
    // Well over to the sports car's side: its close-up takes the places, and keeps them back past the middle.
    eye = { x: 3, z: 0 };
    views.update(1 / 60);
    expect(worn()).toEqual(["veh-cyber"]);
    eye = { x: -0.5, z: 0 };
    views.update(1 / 60);
    expect(worn()).toEqual(["veh-cyber"]);
  });

  it("wears the same look on parked cars whatever order their files came in (as a start with them all in)", async () => {
    // As in the car park P-2: the sports car's close-up is in the props, at hand at once; the Porsche's file
    // comes after. The Porsche nearer, by less than the margin.
    const worn = async (filesFirst: boolean) => {
      const { scene: s, city } = scene();
      const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps });
      if (filesFirst) {
        views.closeUpFiles!.get("veh-porsche-hi", {});
        await views.closeUpFiles!.settled();
      }
      views.spawn(1, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-porsche", 1)[0]!, parked: true }, at(-1, 4));
      views.spawn(2, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-cyber", 1)[0]!, parked: true }, at(2, 4));
      views.update(1 / 60);
      await views.closeUpFiles!.settled();
      views.update(1 / 60);
      return ["veh-porsche", "veh-cyber"].filter((l) => s.getMeshByName(`parked-hi-${l}`)?.isEnabled());
    };
    expect(Math.hypot(2, 4) - Math.hypot(-1, 4)).toBeLessThan(LOOK_MARGIN);
    const atStart = await worn(true);
    expect(atStart).toEqual(["veh-porsche"]);
    expect(await worn(false), "the Porsche's file come in after the sports car's close-up").toEqual(atStart);
  });

  it("chooses the nearest look at hand, keeping the one worn within the margin against looks at hand before", () => {
    const ready = new Map([["a", 5], ["b", 6.5]]);
    const both = new Set(["a", "b"]);
    expect(chooseLook(ready, null, LOOK_MARGIN, both)).toBe("a");
    expect(chooseLook(ready, "b", LOOK_MARGIN, both)).toBe("b");
    // The nearer look just come in: no margin.
    expect(chooseLook(ready, "b", LOOK_MARGIN, new Set(["b"]))).toBe("a");
    expect(chooseLook(new Map([["a", 5], ["b", 7.5]]), "b", LOOK_MARGIN, both)).toBe("a");
    expect(chooseLook(new Map([["a", 5]]), "b", LOOK_MARGIN, both)).toBe("a");
    expect(chooseLook(new Map(), "b", LOOK_MARGIN, both)).toBeNull();
  });
});
