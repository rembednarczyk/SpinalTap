// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CloseUpFiles } from "../src/renderer/vehicle-closeup-files";

/*
 * The looks' close-up files (4.12): a load let go while it came and asked for anew is a load of its
 * own; the old one's answer, a failure or the bytes, must not overwrite the new one's state (the
 * verifier of PR #1347: the look kept no close-up for the rest of the session).
 */
const bytes = (): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/vehicles/veh-porsche-hi.glb", import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

/** A fetch whose answers the test gives, one per ask, in order. */
const held = () => {
  const asks: { ok: (b: ArrayBuffer) => void; fail: (e: Error) => void }[] = [];
  const fetch = (): Promise<ArrayBuffer> => new Promise((ok, fail) => asks.push({ ok, fail }));
  return { asks, fetch };
};

describe("the looks' close-up files (4.12)", () => {
  it("keeps a load asked for anew when the one let go before it fails", async () => {
    const { asks, fetch } = held();
    let letGo = 0;
    const files = new CloseUpFiles((n) => n, () => letGo++, fetch);
    const user = {};
    expect(files.get("veh-porsche-hi", user)).toBeNull();
    files.release("veh-porsche-hi", user);
    expect(files.get("veh-porsche-hi", user)).toBeNull();
    expect(asks).toHaveLength(2);
    // The first, let go, fails; the second comes in: the file is there.
    asks[0]!.fail(new Error("network"));
    await new Promise((ok) => setTimeout(ok, 0));
    expect(files.get("veh-porsche-hi", user)).toBeNull();
    asks[1]!.ok(bytes());
    await files.settled();
    expect(files.get("veh-porsche-hi", user)).not.toBeNull();
    expect(files.loaded).toEqual(["veh-porsche-hi"]);
    // Let go, it goes with what it brought.
    files.release("veh-porsche-hi", user);
    expect(files.loaded).toEqual([]);
    expect(letGo).toBe(1);
  });

  it("keeps the newer load's bytes when the old one answers after it", async () => {
    const { asks, fetch } = held();
    const files = new CloseUpFiles((n) => n, () => undefined, fetch);
    const user = {};
    files.get("veh-porsche-hi", user);
    files.release("veh-porsche-hi", user);
    files.get("veh-porsche-hi", user);
    asks[1]!.ok(bytes());
    await files.settled();
    const file = files.get("veh-porsche-hi", user);
    expect(file).not.toBeNull();
    asks[0]!.ok(bytes());
    await new Promise((ok) => setTimeout(ok, 0));
    expect(files.get("veh-porsche-hi", user)).toBe(file);
  });
});
