import { describe, expect, it } from "vitest";
import type { Steps } from "../src/renderer/drones/plan-steps";
import { lipSteps, shadeSteps } from "../src/renderer/fringe-shade";
import { eggSteps, flatSteps } from "../src/renderer/head-form";

/**
 * How much one step of the work on a file's heads takes (G-2388). A frame in play stops between steps only, so a step without an end is a frame that stands still:
 * counted here in corners read, which do not depend on the machine.
 */

/** So many triangles side by side facing the front, `z` ahead, in a strip a metre long. */
const strip = (n: number, z: number) => {
  const at: number[] = [], uv: number[] = [], faces: number[] = [];
  for (let i = 0; i < n; i++) {
    for (const [x, y] of [[i / n, 0], [(i + 1) / n, 0], [i / n, 0.1]] as const) {
      at.push(x, y, z);
      uv.push(x, 10 * y);
      faces.push(faces.length);
    }
  }
  return { at, uv, faces };
};

/** The list, and how many of its items were read since asked last. */
const counted = (list: readonly number[]) => {
  let reads = 0;
  const item = new Proxy(list as number[], {
    get: (of, key) => {
      if (typeof key === "string" && /^\d+$/.test(key)) reads++;
      return Reflect.get(of, key) as unknown;
    },
  });
  return { item, take: () => [reads, (reads = 0)][0]! };
};

/** What each step read of `list`, in triangles or corners of `per` reads; the first is what comes before the work: the bounds, read at once. */
const loads = (steps: Steps<unknown>, list: { take(): number }, per: number): number[] => {
  const each: number[] = [];
  for (let done = false; !done; ) {
    done = steps.next().done === true;
    each.push(list.take() / per);
  }
  return each.slice(1);
};

describe("a step of the work on a file's heads", () => {
  const MANY = 1000;
  const [face, hair] = [strip(MANY, 0), strip(MANY, 0.01)];

  it("casts 128 triangles of the hair and shades 16 of the face, no more", () => {
    const cast = counted(hair.faces), taken = counted(face.faces);
    expect(Math.max(...loads(shadeSteps(face, [{ ...hair, faces: cast.item }], 1, 0.9, 32), cast, 3))).toBe(128);
    expect(Math.max(...loads(shadeSteps({ ...face, faces: taken.item }, [hair], 1, 0.9, 32), taken, 3))).toBe(16);
  });

  it("looks for the lips' edge on 128 triangles of the face and draws its line in 16", () => {
    const taken = counted(face.faces), each = loads(lipSteps({ ...face, faces: taken.item }, face, 32, new Uint8Array(32 * 32)), taken, 6);
    const edge = Math.ceil(MANY / 128);
    expect([Math.max(...each.slice(0, edge)), Math.max(...each.slice(edge)) * 2]).toEqual([128, 16]);
  });

  it("turns 512 corners to the egg, and names or joins as many of a loose sheet", () => {
    const own = face.at.map((_, i) => (i % 3 === 2 ? 1 : 0)), at = counted(face.at), faces = counted(face.faces);
    expect(Math.max(...loads(eggSteps(at.item, own, { at: [0, 0, 0], half: [1, 1, 1] }, "hair"), at, 3))).toBe(512);
    // A corner seen first is read twice. The last step marks what is loose, all of it at once: a look in a list for each.
    const named = loads(flatSteps(face.at, faces.item, own, own), faces, 1).slice(0, -1);
    expect(Math.max(...named)).toBeLessThanOrEqual(2 * 512);
    // The naming of 3000 corners, and 1000 triangles joined, which read the names alone.
    expect(named.length).toBe(Math.ceil(3000 / 512) + Math.ceil(1000 / 512));
  });
});
