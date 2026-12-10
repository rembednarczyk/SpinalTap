import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sha256Hex } from "../src/sha256";

/* The map port's own SHA-256 (ADR-0115 B3c5c2): node's digest for every length round the blocks' edges and for the table it checks. */

const node = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

describe("SHA-256 in plain JS (FIPS 180-4)", () => {
  it("is node's digest for the empty message, the standard's vectors and every length up to three blocks", () => {
    expect(sha256Hex(new Uint8Array())).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex(new TextEncoder().encode("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    for (let n = 0; n <= 192; n++) {
      const b = Uint8Array.from({ length: n }, (_, i) => (i * 131 + n * 7) & 0xff);
      expect(sha256Hex(b), `${n} B`).toBe(node(b));
    }
  });

  it("is node's digest of the traffic's table the index lists, with its UTF-8 names", () => {
    const text = readFileSync(new URL("../public/map/traffic-routes.json", import.meta.url), "utf8");
    const index = JSON.parse(readFileSync(new URL("../public/map/index.json", import.meta.url), "utf8")) as { routes: { sha256: string } };
    const bytes = new TextEncoder().encode(text);
    expect(bytes.length).toBeGreaterThan(text.length);
    expect(sha256Hex(bytes)).toBe(node(bytes));
    expect(sha256Hex(bytes)).toBe(index.routes.sha256);
  });
});
