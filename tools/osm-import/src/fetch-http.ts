/**
 * The requests of `pnpm osm:fetch` and of the point fetches beside it (`fetch-hydrants.ts`, `fetch-entrances.ts`,
 * `fetch-trees.ts`): a GET with the agents' User-Agent, asked again after a pause when the service answers with an
 * error or the connection drops or times out (G-1916: one drop lost 1605 s of downloads on 21.12). An HTTP 429 is
 * never asked again: the service asks to stop. `net` is given, so a test needs no network.
 */
import { type Net, NET, isDropped } from "../../orto/src/http.ts";
import { USER_AGENT } from "./config.ts";

/** Requests for one address, the first included. */
export const ATTEMPTS = 3;
/** Pause after the first failed request (ms), twice as long after the second. */
export const RETRY_MS = 5000;

export const getBytes = async (url: string, net: Net = NET): Promise<Uint8Array> => {
  for (let i = 1; ; i++) {
    let why: string;
    try {
      const res = await net.fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (res.ok) return new Uint8Array(await res.arrayBuffer());
      why = `${res.status} ${res.statusText}`;
      if (res.status === 429 || i >= ATTEMPTS) throw new Error(`${why}: ${url}`);
    } catch (e) {
      if (!isDropped(e) || i >= ATTEMPTS) throw e;
      why = `connection dropped (${e instanceof Error ? e.message : String(e)})`;
    }
    net.log(`  ${why}, again in ${(RETRY_MS * i) / 1000} s: ${url}`);
    await net.pause(RETRY_MS * i);
  }
};
