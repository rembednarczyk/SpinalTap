/**
 * The houses of the register of monuments (`data/nid/register.json`, G-2253) that the map tags neither `heritage` nor
 * `historic`: the outline the register draws for an entry was laid on the map's houses and the address of its list checked
 * against the map's. The file says how each was matched; the ones in doubt stand in it apart and are not read here.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO } from "./paths.ts";

export interface RegisterHouse {
  /** The map's element: `w…`, `r…`, or an id of the project's own for a house the map lacks. */
  readonly id: string;
  /** The entry of the register: `A/267`. */
  readonly entry: string;
  /** The object on the register's map: `BK.7498`. */
  readonly nid: string;
  readonly address: string;
  /** What the match stands on: the same outline, a part of the object's, or over half of it at the entry's address. */
  readonly match: "outline" | "part" | "address";
}

export interface RegisterFile {
  readonly houses: readonly RegisterHouse[];
  /** Houses by an entry's outline or address that is not surely theirs, with the reason: the map's curator decides. */
  readonly doubtful: readonly { readonly id: string; readonly entry?: string; readonly address: string; readonly why: string }[];
}

export const loadRegister = (root = REPO): RegisterFile => JSON.parse(readFileSync(join(root, "data/nid/register.json"), "utf8")) as RegisterFile;

/** The entries by the house's element of the map. */
export const REGISTER: ReadonlyMap<string, string> = new Map(loadRegister().houses.map((h) => [h.id, h.entry]));
