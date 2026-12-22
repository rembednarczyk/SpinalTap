import { describe, expect, it } from "vitest";
import type { Net } from "../../orto/src/http.ts";
import { USER_AGENT } from "../src/config.ts";
import { getBytes } from "../src/fetch-http.ts";

/** A dropped connection as Node throws it, by its code. */
const drop = (code: string) => new TypeError("fetch failed", { cause: Object.assign(new Error("gone"), { code }) });

/** A network giving the answers one by one: an error thrown or a status; what was asked and paused. */
const net = (answers: readonly (Error | number)[]) => {
  const asked: (string | null)[] = [];
  const pauses: number[] = [];
  const fake: Net = {
    fetch: (_url, init) => {
      const a = answers[asked.length];
      asked.push(new Headers(init?.headers).get("User-Agent"));
      if (a === undefined) throw new Error("asked more than there are answers");
      return a instanceof Error ? Promise.reject(a) : Promise.resolve(new Response(a === 200 ? "ok" : "", { status: a }));
    },
    pause: (ms) => (pauses.push(ms), Promise.resolve()),
    log: () => {},
  };
  return { net: fake, asked, pauses };
};
const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe("the requests of osm:fetch (G-1916)", () => {
  it.each(["ECONNRESET", "ETIMEDOUT", "UND_ERR_SOCKET", "UND_ERR_HEADERS_TIMEOUT"])("asks again after %s, twice at most, each time after a longer pause", async (code) => {
    const n = net([drop(code), drop(code), 200]);
    expect(text(await getBytes("https://osm/a", n.net))).toBe("ok");
    expect(n.asked).toEqual([USER_AGENT, USER_AGENT, USER_AGENT]);
    expect(n.pauses).toEqual([5000, 10000]);
    const gone = net([drop(code), drop(code), drop(code), 200]);
    await expect(getBytes("https://osm/a", gone.net)).rejects.toThrow("fetch failed");
    expect(gone.asked).toHaveLength(3);
  });

  it("asks again when the body breaks off after its headers", async () => {
    const broken = new Response(new ReadableStream({ start: (c) => c.error(drop("UND_ERR_SOCKET")) }));
    const answers = [broken, new Response("whole")];
    const n = net([]);
    expect(text(await getBytes("https://osm/a", { ...n.net, fetch: () => Promise.resolve(answers.shift()!) }))).toBe("whole");
    expect(n.pauses).toEqual([5000]);
  });

  it("asks again after a server's error as before, and says the last one", async () => {
    const n = net([503, drop("ECONNRESET"), 200]);
    expect(text(await getBytes("https://osm/a", n.net))).toBe("ok");
    await expect(getBytes("https://osm/a", net([503, 503, 502, 200]).net)).rejects.toThrow("502 : https://osm/a");
  });

  it("never asks again after HTTP 429, a drop before it or not, nor after an error that is no drop", async () => {
    const n = net([429, 200]);
    await expect(getBytes("https://osm/a", n.net)).rejects.toThrow("429 : https://osm/a");
    expect([n.asked.length, n.pauses]).toEqual([1, []]);
    const late = net([drop("ECONNRESET"), 429, 200]);
    await expect(getBytes("https://osm/a", late.net)).rejects.toThrow("429");
    expect(late.asked).toHaveLength(2);
    const bug = net([new TypeError("Invalid URL"), 200]);
    await expect(getBytes("https://osm/a", bug.net)).rejects.toThrow("Invalid URL");
    expect(bug.asked).toHaveLength(1);
  });
});
