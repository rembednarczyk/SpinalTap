import { describe, expect, it } from "vitest";
import { ModelBytes } from "../src/renderer/model-bytes";

describe("one download for the readers of a file (G-808, G-2130)", () => {
  // A parser may take its buffer over (a worker's transfer detaches it), which would leave the other reader none.
  it("gives a reader that joins the download its own copy of the bytes", async () => {
    let asked = 0;
    const bytes = new ModelBytes();
    const source = async () => {
      asked++;
      return new Uint8Array([1, 2, 3]).buffer;
    };
    const [first, second] = await Promise.all([bytes.get("a.glb", source), bytes.get("a.glb", source)]);
    expect(asked).toBe(1);
    new Uint8Array(first).fill(0);
    expect([...new Uint8Array(second)]).toEqual([1, 2, 3]);
    expect(bytes.held).toBe(0);
  });
});
