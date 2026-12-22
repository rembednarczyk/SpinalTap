import type { FigureReport } from "./measure/report.ts";
import { GIRTHS } from "./measure/girths.ts";

const cm = (x: number | null): string => (x === null ? "–" : x.toFixed(1));

/** The report on a screen: sizes, then the faults, a line each. */
export const summary = (who: string, r: FigureReport, lines = 12): string[] => [
  `${who}: wzrost ${cm(r.size.height)} cm (z włosami ${cm(r.size.withHair)}), ${r.facts.triangles} trójkątów, ${r.facts.meshes} siatek, miny: ${r.facts.face.join(" ") || "brak"}`,
  `  obwody w cm, z ubraniem / sama skóra: ${GIRTHS.map((g) => `${g} ${cm(r.size.over[g])} / ${cm(r.size.skin[g])}`).join("; ")}`,
  `  stopy nad podłogą w cm: ${r.poses.map((p) => `${p.name} ${cm(p.feetCm)}`).join("; ")}`,
  ...(r.faults.length === 0 ? ["  wady: brak"] : [`  wady: ${r.faults.length}`, ...r.faults.slice(0, lines).map((f) => `  - ${f}`)]),
  ...(r.faults.length > lines ? [`  … i ${r.faults.length - lines} dalszych w raport.json`] : []),
];
