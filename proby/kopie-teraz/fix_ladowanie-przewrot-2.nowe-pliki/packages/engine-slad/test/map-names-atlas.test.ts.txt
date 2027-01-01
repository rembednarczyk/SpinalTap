import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { type DynamicTexture, FreeCamera, RawTexture, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { MapSignMaterial, NAME_SLOTS } from "../src/renderer/mapcity/map-signs";
import { NAME_ROWS } from "../src/renderer/mapcity/name-rows";

/*
 * G-916: the names atlas has `NAME_SLOTS` rows for the whole city's 126 building names. A row was
 * given a name the first time a cell asked for it and kept for good, so once the player had seen a
 * few districts every later district's name plaques went undrawn. A cell now gives its rows back
 * when it goes (its chunk streamed out), and a row nobody uses takes the next name.
 */

const makeCity = () => {
  const scene = new Scene(new NullEngine());
  const atlas = RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene);
  return new MapCity({ scene, materials: new ToonMaterials(scene), shadow: null, quality: "high", signAtlas: atlas });
};

const square = [
  { x: -5, z: -5 },
  { x: 5, z: -5 },
  { x: 5, z: 5 },
  { x: -5, z: 5 },
];
const named = (name: string, look: number): MapView => ({ kind: "building", outline: square, height: 14, levels: 4, use: "residential", look, name });

/** Vertices of the city's sign meshes. */
const signVertices = (city: MapCity): number => city.meshes.filter((m) => m.name.startsWith("map-signs")).reduce((n, m) => n + m.getTotalVertices(), 0);

/** A row of `count` named buildings along x from `x0`, ids from `id0`, names `prefix 0..`. */
const street = (city: MapCity, id0: number, x0: number, count: number, prefix: string): number[] => {
  const ids = Array.from({ length: count }, (_, i) => id0 + i);
  ids.forEach((id, i) => city.spawn(id, named(`${prefix} ${i}`, id), { x: x0 + (i % 8) * 14, y: 0, z: 10 + Math.floor(i / 8) * 14 }));
  city.flush();
  return ids;
};

describe("the names atlas when the city streams (G-916)", () => {
  it("draws a district's plaques after more names than the atlas holds have come and gone", () => {
    const fresh = makeCity();
    street(fresh, 1000, 2000, 6, "Kamienica B");
    const expected = signVertices(fresh);
    expect(expected).toBeGreaterThan(0);

    const city = makeCity();
    // A district with more names than the atlas has rows, streamed in and out.
    const gone = street(city, 1, 0, NAME_SLOTS + 8, "Kamienica A");
    for (const id of gone) city.despawn(id);
    city.flush();
    street(city, 1000, 2000, 6, "Kamienica B");
    expect(signVertices(city)).toBe(expected);
  });

  it("keeps a row while any cell still uses its name, and the landmarks' rows for good", () => {
    const scene = new Scene(new NullEngine());
    const signs = new MapSignMaterial(scene, RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene));
    const a = signs.slotFor("Hotel Europa");
    expect(signs.slotFor("Hotel Europa")).toBe(a);
    signs.release("Hotel Europa");
    // Still asked for once more: the row stays and a new name gets another.
    expect(signs.slotFor("Pałac Parysów")).not.toBe(a);
    signs.release("Hotel Europa");
    expect(signs.slotFor("Trybunał Koronny")).toBe(a);
    // Filled up, a name gets no row; one given back makes room.
    for (let k = 0; k < NAME_SLOTS; k++) signs.slotFor(`Kamienica ${k}`);
    expect(signs.slotFor("Wieża Trynitarska")).toBeNull();
    signs.release("Kamienica 3");
    expect(signs.slotFor("Wieża Trynitarska")).not.toBeNull();
    // A landmark's text is never given back.
    signs.release("MDCCLXXXV");
    expect(signs.slotFor("Kamienica X")).toBeNull();
    expect(signs.slotFor("MDCCLXXXV")).not.toBeNull();
  });
});

describe("the names atlas on its way to the card (G-2042)", () => {
  it("goes once before the next frame with every row written since the last, and not at all without a new one", () => {
    const engine = new NullEngine();
    // A canvas that takes any call: what is drawn on it does not matter here, only when it is sent.
    const ctx: unknown = new Proxy({}, { get: (_, k) => (k === "getImageData" ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8Array(w * h * 4) }) : k === "measureText" ? () => ({ width: 1 }) : () => {}), set: () => true });
    engine.createCanvas = (width, height) => ({ width, height, getContext: () => ctx }) as never;
    const scene = new Scene(engine);
    new FreeCamera("eye", Vector3.Zero(), scene);
    const signs = new MapSignMaterial(scene);
    const names = scene.textures.find((t) => t.name === "map-names") as DynamicTexture;
    let sent = 0;
    names.update = () => void sent++;
    scene.render();
    // The landmarks' texts, written as the material was made.
    expect(sent).toBe(1);
    scene.render();
    expect(sent).toBe(1);
    for (const name of ["Hotel Europa", "Pałac Parysów", "Hotel Europa"]) signs.slotFor(name);
    expect(sent).toBe(1);
    // Before the frame is drawn: sent after it, a plaque would show one frame of an empty row or another house's name.
    let before = 0;
    scene.onBeforeDrawPhaseObservable.addOnce(() => void (before = sent));
    scene.render();
    expect([before, sent]).toEqual([2, 2]);
    // A name with a row already: nothing new to send.
    signs.slotFor("Pałac Parysów");
    scene.render();
    expect(sent).toBe(2);
  });
});

/** The names the city's plaques hold a row for. */
const drawnNames = (city: MapCity): string[] => {
  const cells = (city as unknown as { cells: Map<string, { names: string[] }> }).cells;
  return [...new Set([...cells.values()].flatMap((c) => c.names))].sort();
};

/** Each sign mesh's vertex count and positions' sum (the atlas row a plaque reads may differ). */
const signShapes = (city: MapCity): Record<string, string> =>
  Object.fromEntries(
    city.meshes
      .filter((m) => m.name.startsWith("map-signs"))
      .map((m) => [m.name, `${m.getTotalVertices()}:${Array.from(m.getVerticesData("position") ?? []).reduce((a: number, v: number) => a + v, 0).toFixed(3)}`]),
  );

/** One frame of the renderer: flush, then the update with the player's place. */
const frame = (city: MapCity, x: number): void => {
  city.flush();
  city.update(1 / 60, { x, y: 2, z: 10 }, false);
};

describe("the names atlas's rows go to the names nearest the player (#1349)", () => {
  // A street of more names than the atlas has rows for, one every 13 m along x, all within `NAME_REACH`.
  const COUNT = NAME_SLOTS + 8;
  const label = (i: number) => `Kamienica ${String(i).padStart(2, "0")}`;
  const spawnStreet = (city: MapCity, order: readonly number[]): void => {
    for (const i of order) city.spawn(i + 1, named(label(i), i), { x: i * 13, y: 0, z: 10 });
  };
  const forward = Array.from({ length: COUNT }, (_, i) => i);

  it("draws the same plaques at a place whichever way the player came and in whatever order the street streamed in", () => {
    const fresh = makeCity();
    spawnStreet(fresh, forward);
    for (let f = 0; f < 3; f++) frame(fresh, 0);
    const want = drawnNames(fresh);
    expect(want).toEqual(forward.slice(0, NAME_ROWS).map(label));

    // Streamed in from the street's other end with the player there, then the player walks back.
    const back = makeCity();
    spawnStreet(back, [...forward].reverse());
    for (let f = 0; f < 3; f++) frame(back, COUNT * 13);
    expect(drawnNames(back)).toEqual(forward.slice(COUNT - NAME_ROWS).map(label));
    const solidsOf = (c: MapCity) => c.meshes.filter((m) => /^map-(far|ground|water)-/.test(m.name)).map((m) => m.uniqueId);
    const solids = solidsOf(back);
    for (let f = 0; f < 3; f++) frame(back, 0);
    expect(drawnNames(back)).toEqual(want);
    // The plaques are the fresh city's, and only the cells' signs were built again: their far solids, ground and water stay.
    expect(signShapes(back)).toEqual(signShapes(fresh));
    expect(solidsOf(back)).toEqual(solids);
  });
});
