// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { type Material, MultiMaterial, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import { vehicleTemplates } from "../src/renderer/vehicle-models";
import { CloseUpFiles } from "../src/renderer/vehicle-closeup-files";
import { CLOSE_UP_IDLE } from "../src/renderer/vehicle-closeup-pools";
import { VEHICLE_VARIANTS, pickVariant } from "../src/renderer/vehicle-variants";
import { LOOK_MARGIN, chooseLook } from "../src/renderer/vehicle-fleet-looks";
import { VehicleViews } from "../src/renderer/vehicle-views";

/** A close-up pool's body's material: the first of its two since its panes have their own (ADR-0131 stage 3b). */
const bodyOf = (m: Material | null): Material | null => (m instanceof MultiMaterial ? (m.subMaterials[0] ?? null) : m);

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
/** The props file and the Kozioł's close-up, loaded with it (ADR-0131, 18.12). */
const vehicleProps = mergeCityProps(parseCityProps(bytesOf("vehicle-props.glb")), parseCityProps(bytesOf("vehicles/veh-koziol-hi.glb")));
const porscheBytes = bytesOf("vehicles/veh-porsche.glb");
const porscheHiBytes = bytesOf("vehicles/veh-porsche-hi.glb");
const porsche = parseCityProps(porscheBytes);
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

describe("the looks' close-ups in files of their own (4.12)", () => {
  it("picks the Porsche on the sedan and the hatchback and the Datsun on its own body once their files are in, the sports car on the others", () => {
    expect(VEHICLE_VARIANTS.sedan.map((v) => v.key)).toEqual(["veh-koziol", "veh-porsche"]);
    expect(VEHICLE_VARIANTS.datsun.map((v) => v.key)).toEqual(["veh-datsun"]);
    expect(VEHICLE_VARIANTS.hatchback.map((v) => v.key)).toEqual(["veh-koziol", "veh-porsche"]);
    const withoutIt = (k: string) => kit.models.has(k) || vehicleProps.models.has(k);
    for (let i = 0; i < 50; i++) expect(pickVariant("sedan", i, withoutIt)?.key).toBe("veh-koziol");
    // With the Datsun's file in: its own body wears it, and no other (a third of the drawn sedans get that body, 4.12);
    // before it the kit's sedan in its size.
    const datsun = mergeCityProps(props, parseCityProps(bytesOf("vehicles/veh-datsun.glb")));
    const withIt = (k: string) => kit.models.has(k) || datsun.models.has(k);
    for (let i = 0; i < 300; i++) expect(pickVariant("datsun", i, withIt)?.key).toBe("veh-datsun");
    for (let i = 0; i < 300; i++) for (const m of ["sedan", "hatchback"] as const) expect(pickVariant(m, i, withIt)?.key).not.toBe("veh-datsun");
    expect(pickVariant("datsun", 3, withoutIt)).toBeNull();
    expect(vehicleTemplates(kit, "datsun", 0, { props: null, variant: null })).not.toBeNull();
    const own = vehicleTemplates(kit, "datsun", 0, { props: { data: datsun, uvs: [] }, variant: { key: "veh-datsun", weight: 1 } });
    expect(own?.closeUp).toBe("veh-datsun-hi");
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
    const [p, c] = [seedsOf("veh-porsche", 8), seedsOf("veh-koziol", 8)];
    // Sixteen parked sedans, the looks in turn, 2 m apart from 4 m off the eye.
    for (let i = 0; i < 16; i++) views.spawn(i + 1, { kind: "vehicle", model: "sedan", tint: (i % 2 ? c : p)[i >> 1]!, parked: true }, at(0, 4 + i * 2));
    views.update();
    // The nearest (a Porsche) waits in its near version while its file comes: the sports cars wear theirs, all eight.
    expect(views.stats.closeUpLooks).toEqual(["veh-koziol"]);
    expect(views.stats.high).toBe(8);
    expect(views.closeUpFiles!.loaded).toEqual([]);
    await views.closeUpFiles!.settled();
    views.update();
    // Its file in, the nearest's look takes the places: the eight Porsches, the sports cars back in their near
    // versions. One pool drawn, one draw call more than the fleet's (the car park P-2's budget, PR #1347).
    expect(views.stats.closeUpLooks).toEqual(["veh-koziol", "veh-porsche"]);
    expect(views.stats.high).toBe(8);
    expect(views.stats.meshes).toBe(2);
    expect(s.getMeshByName("parked-hi-veh-koziol")!.isEnabled()).toBe(false);
    // Each pool on its look's skin.
    const [mp, mc] = [views.closeUpMaterial("veh-porsche", false)!, views.closeUpMaterial("veh-koziol", false)!];
    expect(mp).not.toBe(mc);
    expect(bodyOf(s.getMeshByName("parked-hi-veh-porsche")!.material)).toBe(mp);
    expect(bodyOf(s.getMeshByName("parked-hi-veh-koziol")!.material)).toBe(city.skinMaterial("veh-koziol"));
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
    expect(bodyOf(s.getMeshByName("vehicles-hi-veh-porsche")!.material)).toBe(skin);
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
    expect(s.getMeshByName("vehicles-hi-veh-koziol")?.isEnabled() ?? false, "one pool drawn").toBe(false);
    expect(views.stats).toMatchObject({ high: 1, meshes: 2 });
  });

  // The verifier's probe of PR #1347, round 3: her other cars are simulated as hers are (wheels), and are
  // cars as any other; only the one the camera chases, or the one whose door moves, comes first.
  const wheels = [0, 1, 2, 3].map(() => ({ rolled: 0, steer: 0.2, lift: 0 }));
  const twoCars = async (chase: { x: number; z: number } | null, porsche: object, sports: object, fetch = closeUps.fetch) => {
    const { scene: s, city } = scene();
    const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => ({ x: 0, z: 0 }), quality: "high", closeUps: { ...closeUps, fetch }, chase: () => chase });
    views.spawn(1, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-porsche", 1)[0]! }, { ...at(0, 0), ...porsche });
    views.spawn(2, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-koziol", 1)[0]! }, { ...at(0, 0), ...sports });
    views.update(1 / 60);
    await views.closeUpFiles!.settled();
    for (let i = 0; i < 3; i++) views.update(1 / 60);
    return { s, views, worn: ["veh-porsche", "veh-koziol"].filter((l) => s.getMeshByName(`vehicles-hi-${l}`)?.isEnabled()) };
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
    expect(s.getMeshByName("vehicles-hi-veh-koziol")?.isEnabled(), "the sports car 6 m off, behind two Porsches 3 and 4 m off").toBe(true);
    expect(views.stats.high).toBe(1);
  });

  it("keeps the parked cars' look until another is nearer by a margin, not swapping the pool at every step", async () => {
    const { scene: s, city } = scene();
    let eye = { x: -4, z: 0 };
    const views = new VehicleViews({ scene: s, kit: () => city, glow: null, eye: () => eye, quality: "high", closeUps });
    // A Porsche and a sports car parked 4 m apart across the eye's way.
    views.spawn(1, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-porsche", 1)[0]!, parked: true }, at(-2, 4));
    views.spawn(2, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-koziol", 1)[0]!, parked: true }, at(2, 4));
    views.update(1 / 60);
    await views.closeUpFiles!.settled();
    views.update(1 / 60);
    const worn = () => ["veh-porsche", "veh-koziol"].filter((l) => s.getMeshByName(`parked-hi-${l}`)?.isEnabled());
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
    expect(worn()).toEqual(["veh-koziol"]);
    eye = { x: -0.5, z: 0 };
    views.update(1 / 60);
    expect(worn()).toEqual(["veh-koziol"]);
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
      views.spawn(2, { kind: "vehicle", model: "sedan", tint: seedsOf("veh-koziol", 1)[0]!, parked: true }, at(2, 4));
      views.update(1 / 60);
      await views.closeUpFiles!.settled();
      views.update(1 / 60);
      return ["veh-porsche", "veh-koziol"].filter((l) => s.getMeshByName(`parked-hi-${l}`)?.isEnabled());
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
