import type { LublinChunkData, LublinPropTable } from "@seki/sim/lublin";
import type { LublinTables } from "../../../sim/src/content/lublin/tile-slot";
import { INDEX, round } from "../../../sim/test/fixtures/tile-registry";

/**
 * The city's tables over the tiles round a point, shut from the start (ADR-0115 B3c5c3b, the curator's W6): a chunk
 * off them is the registry's ghost, which throws on any read past its id, district and bounds, and so is a furniture
 * row of such a chunk. Every read of a ghost is kept before it throws, so a reader that catches the error, or a ghost
 * that answers, is seen too. No window in which the ghosts read the city: a module that reads a ghost as it loads
 * fails to load.
 */
export interface ShutRing {
  /** The chunks whose tiles are off the point's radius. */
  readonly out: ReadonlySet<string>;
  /** Every read of a ghost so far. */
  readonly reads: string[];
  readonly tables: LublinTables;
}

const INDEX_KEYS = new Set(["id", "district", "bounds"]);

/** `target` with each read `owns` names kept in `reads` before it is made. */
const kept = <T extends object>(target: T, name: string, owns: (k: string | symbol) => boolean, reads: string[]): T =>
  new Proxy(target, {
    get: (t, k) => (owns(k) && reads.push(`${name}.${String(k)}`), Reflect.get(t, k)),
    has: (t, k) => (owns(k) && reads.push(`${name} in ${String(k)}`), Reflect.has(t, k)),
    ownKeys: (t) => (reads.push(`${name} keys`), Reflect.ownKeys(t)),
    getOwnPropertyDescriptor: (t, k) => (owns(k) && reads.push(`${name} own ${String(k)}`), Reflect.getOwnPropertyDescriptor(t, k)),
  });

/** The tables over the tiles round `at`, the others' chunks ghosts shut from the start. */
export const shutRing = (at: { readonly x: number; readonly z: number }): ShutRing => {
  const registry = round(at);
  const out = new Set(INDEX.tiles.filter((t) => !registry.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
  const reads: string[] = [];
  const content = (k: string | symbol): boolean => typeof k === "string" && !INDEX_KEYS.has(k);
  const chunks = registry.tables.chunks.map((c): LublinChunkData => (out.has(c.id) ? kept(c, c.id, content, reads) : c));
  const props = kept<LublinPropTable>(registry.tables.props, "props", (k) => typeof k === "string" && out.has(k), reads);
  return { out, reads, tables: { ...registry.tables, chunks, props } };
};
