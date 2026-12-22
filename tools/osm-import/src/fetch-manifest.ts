/**
 * The manifest of the raw tiles `pnpm osm:fetch` downloads (ADR-0114 E3a): for each OpenStreetMap
 * map tile and NMT tile of the cache `data/osm/cache/` (outside git) its address, download date,
 * size and sha256, as `data/gugik/sources.json` keeps the GUGiK sets. It says which raw bytes the
 * committed extracts came from; a cached tile whose bytes differ from it is reported (the cache
 * holds another download than the one recorded). `map-refresh` gives the file its old text back
 * when only the dates moved (`DATED_MANIFESTS`).
 *
 * A fetch cut short changes no committed file (G-1907), but its tiles stay in the cache: their entries wait beside them
 * (`WAITING_TILES`, not committed) and join the manifest with the first whole fetch that reads those tiles.
 */
import { createHash } from "node:crypto";

/**
 * The manifest, from the repository root. In a folder of its own: the scan and the tests read every
 * `data/osm/*.json` as a district's extract (found by the first fetch, ADR-0114 E5).
 */
export const FETCH_MANIFEST = "data/osm/sources/tiles.json";

/** The entries of tiles cached by a fetch cut short, from the repository root. */
export const WAITING_TILES = "data/osm/cache/tiles.json";

/** One raw tile of the cache, by its file name. */
export interface RawTile {
  readonly url: string;
  readonly fetched: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface ManifestFile {
  readonly about: string;
  readonly license: Readonly<Record<"osm" | "nmt", string>>;
  readonly tiles: Readonly<Record<string, RawTile>>;
}

const ABOUT =
  "Raw tiles of pnpm osm:fetch (tools/osm-import/src/fetch.ts), cached in data/osm/cache/ and not committed: OSM API map tiles (osm-*.osm) and GUGiK NMT WCS tiles (nmt-*.asc). ADR-0114 E3a.";
const LICENSE = {
  osm: "ODbL 1.0, © OpenStreetMap contributors",
  nmt: "Główny Urząd Geodezji i Kartografii (geoportal.gov.pl), NMT: free for any use (art. 40a Prawo geodezyjne i kartograficzne)",
} as const;

export const sha256Of = (body: Uint8Array): string => createHash("sha256").update(body).digest("hex");

/** The download date as the manifests keep it (`YYYY-MM-DD`). */
export const today = (): string => new Date().toISOString().slice(0, 10);

/** The manifest in memory: tiles recorded at download, checked when read from the cache. */
export class FetchManifest {
  private readonly tiles: Map<string, RawTile>;
  private readonly waiting: Map<string, RawTile>;
  /** The tiles recorded since the file was read. */
  private readonly fresh = new Set<string>();

  /** From the file's text, or empty without one, and the text of `WAITING_TILES`, when there is one. */
  constructor(text: string | null, waiting: string | null = null) {
    const tilesOf = (t: string | null) => new Map(Object.entries(t === null ? {} : (JSON.parse(t) as Pick<ManifestFile, "tiles">).tiles));
    this.tiles = tilesOf(text);
    this.waiting = tilesOf(waiting);
  }

  /** Whether a tile was recorded since the file was read (only then is it written). */
  get recorded(): boolean {
    return this.fresh.size > 0;
  }

  /** A tile just downloaded: its entry replaces the old one. */
  record(name: string, url: string, body: Uint8Array, fetched: string): void {
    this.set(name, { url, fetched, bytes: body.byteLength, sha256: sha256Of(body) });
  }

  /**
   * A tile read from the cache: a warning when its bytes are not the ones recorded or it has no
   * entry, `null` when they are. A tile of a fetch cut short, still as that one cached it, is recorded now.
   */
  check(name: string, body: Uint8Array): string | null {
    const known = this.waiting.get(name) ?? this.tiles.get(name);
    if (!known) return `${name}: not in ${FETCH_MANIFEST}; run osm:fetch --refresh to record it`;
    const sum = sha256Of(body);
    if (known.sha256 === sum && known.bytes === body.byteLength) {
      if (this.waiting.has(name)) this.set(name, known);
      return null;
    }
    return `${name}: WARNING sha256 ${sum} differs from ${FETCH_MANIFEST} (${known.sha256}, ${known.fetched}): the cache holds another download`;
  }

  get(name: string): RawTile | undefined {
    return this.tiles.get(name);
  }

  private set(name: string, tile: RawTile): void {
    this.tiles.set(name, tile);
    this.waiting.delete(name);
    this.fresh.add(name);
  }

  /** The text of `WAITING_TILES` after a run, `null` for none: the tiles still waiting, and after one cut short its own too. */
  waitingText(cutShort: boolean): string | null {
    const own = cutShort ? [...this.fresh].map((n) => [n, this.tiles.get(n)!] as const) : [];
    const tiles = Object.fromEntries([...this.waiting, ...own]);
    return Object.keys(tiles).length === 0 ? null : `${JSON.stringify({ tiles }, null, 1)}\n`;
  }

  /** The file's text: tiles sorted by name, so the same downloads give the same bytes. */
  text(): string {
    const tiles = Object.fromEntries([...this.tiles].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    const file: ManifestFile = { about: ABOUT, license: LICENSE, tiles };
    return `${JSON.stringify(file, null, 1)}\n`;
  }
}
