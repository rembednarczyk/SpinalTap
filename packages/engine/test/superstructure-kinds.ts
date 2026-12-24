import { drawSuper } from "../src/renderer/mapcity/superstructure";
import { type SuperDesign, superDesigns } from "../src/renderer/mapcity/superstructure/assigned";
import { type SuperType, superColors } from "../src/renderer/mapcity/superstructure/colors";
import type { Level, SuperFrame } from "../src/renderer/mapcity/superstructure/frame";
import { Ledger } from "../src/renderer/mapcity/superstructure/load";
import { akwedukt } from "../src/renderer/mapcity/superstructure/types/akwedukt";
import { arkada } from "../src/renderer/mapcity/superstructure/types/arkada";
import { golebnik } from "../src/renderer/mapcity/superstructure/types/golebnik";
import { jarzmo } from "../src/renderer/mapcity/superstructure/types/jarzmo";
import { kapsuly } from "../src/renderer/mapcity/superstructure/types/kapsuly";
import { nawis } from "../src/renderer/mapcity/superstructure/types/nawis";
import { warsztat } from "../src/renderer/mapcity/superstructure/types/warsztat";
import { wodociag } from "../src/renderer/mapcity/superstructure/types/wodociag";
import type { FacadeFrame } from "../src/renderer/mapcity/facade-frame";
import { lookOfId } from "../src/renderer/mapcity/facade2077/assigned";
import { planFarVertical, planNearVertical } from "../src/renderer/mapcity/vertical-plan";
import { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { drawn } from "./superstructure-load";

/** The superstructures the tests look over (ADR-0143, P3b): the nine houses on the map and each type at the ends of its range. */

export interface House {
  readonly d: SuperDesign;
  readonly f: FacadeFrame;
}
export const houses = (): readonly House[] => superDesigns().map((d) => ({ d, f: clinicCell().frames.find((f) => f.b.look >>> 0 === lookOfId(d.id))! }));

const cache = new Map<string, { readonly ledger: Ledger; readonly solid: MeshSink; readonly signs: MeshSink }>();
/** A house of the table as drawn at a level; kept, for many tests read the same. */
export const built = ({ d, f }: House, level: Level) => {
  const key = `${d.id} ${level}`;
  let out = cache.get(key);
  if (!out) {
    out = { ledger: new Ledger(), solid: new MeshSink(), signs: new MeshSink() };
    if (!drawSuper({ solid: out.solid, signs: out.signs }, f, level, out.ledger)) throw new Error(`${d.id} has no superstructure`);
    cache.set(key, out);
  }
  return out;
};

export interface Extreme {
  readonly name: string;
  readonly rise: number;
  readonly front: number;
  readonly deep: number;
  readonly draw: (fr: SuperFrame) => void;
}
/** How many more vertices a level's superstructures of 2077 take than the tiers they stand for, without props, on these buildings. */
export const swapped = (level: Level, frames: readonly FacadeFrame[] = clinicCell().frames): number => houses().filter((h) => frames.some((f) => f.b.look === h.f.b.look)).reduce((sum, h) => {
  const tiers = new MeshSink();
  if (level === "far") planFarVertical(tiers, h.f);
  else planNearVertical(tiers, h.f);
  return sum + built(h, level).solid.vertexCount - tiers.vertexCount;
}, 0);

const COLORS = (t: SuperType) => superColors(t, "#d7b289", "#ff7a2f", "#ffbe6a");
const bay = (front: number): number => front / Math.max(2, Math.round(front / 2.9));

/** Each type at the least and the most storeys and widths it is made for. */
export const EXTREMES: readonly Extreme[] = ([["arkada", 2, 6.4, 6.5], ["arkada", 3, 14, 9], ["golebnik", 2, 5.2, 6.5], ["golebnik", 3, 8, 8], ["warsztat", 2, 5.2, 6], ["warsztat", 3, 13, 9], ["kapsuly", 2, 6, 5], ["kapsuly", 6, 11, 9], ["nawis", 4, 11.2, 8.5], ["nawis", 6, 20, 12.6], ["jarzmo", 4, 8.8, 7.6], ["jarzmo", 8, 14, 10.5], ["akwedukt", 6, 13.2, 11.6], ["akwedukt", 8, 20, 12], ["wodociag", 3, 4.8, 5], ["wodociag", 8, 5.6, 6], ["wodociag", 5, 18, 8]] as const).map(([type, n, front, deep], i) => {
  const size = { rise: n * 3, bay: bay(front), depth: deep };
  const draw = (fr: SuperFrame): void => {
    const m = COLORS(type);
    if (type === "arkada") arkada.draw(fr, m, size);
    else if (type === "golebnik") golebnik.draw(fr, m, size);
    else if (type === "warsztat") warsztat.draw(fr, m, size);
    else if (type === "kapsuly") kapsuly.draw(fr, m, { ...size, open: i % 2 ? 1 : -1 });
    else if (type === "nawis") nawis.draw(fr, m, size);
    else if (type === "jarzmo") jarzmo.draw(fr, m, size);
    else if (type === "akwedukt") akwedukt.draw(fr, m, { ...size, depth: Math.min(8, deep - 3.2), span: [0.6, front - 0.6] });
    else wodociag.draw(fr, m, size);
  };
  return { name: `${type}, ${n} storeys, ${front} m`, rise: n * 3, front, deep: type === "kapsuly" ? 20 : deep, draw };
});
export const extreme = (e: Extreme, level: Level) => drawn(e.front, level, e.draw);

/** Extents of a part: across, up and out, only where it stands over `from` (m). */
export const extent = ({ ledger }: { readonly ledger: Ledger }, part: string, from = -Infinity): number[] => {
  const at = ledger.corners.filter((c) => c.part === part && c.p[1] >= from);
  return [0, 1, 2].flatMap((k) => [Math.min(...at.map((c) => c.p[k as 0])), Math.max(...at.map((c) => c.p[k as 0]))]);
};
