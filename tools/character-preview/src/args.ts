import { SHEET_NAMES, type SheetName } from "./sheets.ts";
import { shadingProblem } from "./shading.ts";

/** What the card keeps the textures as: ASTC on a phone, BC7 on a computer. */
const KTX2_FORMATS = ["astc", "bc7"] as const;
export type Ktx2Format = (typeof KTX2_FORMATS)[number];

export interface Args {
  /** The examined file, or the key of a named character of the game. */
  readonly model: string;
  readonly out: string;
  readonly sheets: readonly SheetName[];
  /** Today's file or character, for the sheet of both and its own report. */
  readonly today: string | null;
  readonly bodies: readonly string[];
  readonly report: boolean;
  readonly scale: number | null;
  readonly shadings: readonly string[];
  readonly quality: "high" | "medium" | "low";
  readonly captions: boolean;
  readonly twice: boolean;
  /** The compressed files of `models/ktx2` in place of the game's, in this format of the card (ADR-0076); null: today's. */
  readonly ktx2: Ktx2Format | null;
}

export const HELP = `Podgląd pliku postaci w rendererze gry bez miasta: stałe arkusze i raport liczbowy (ADR-0132 E2b).
Użycie: pnpm podglad:postac <plik.vrm|.glb | klucz obsady, np. mori> --out <katalog> [--arkusze szybki,obrot,…] [--dzis <plik|klucz>]
  [--ciala a.vrm,b.vrm,…] [--skala S] [--jakosc high|medium|low] [--cieniowanie gra|dawne] [--ktx2 astc|bc7] [--bez-raportu] [--bez-podpisow] [--powtorka]
Wejście: arkusze ${SHEET_NAMES.join(", ")} (domyślnie szybki); porownanie wymaga --dzis, ciala wymaga --ciala (2–8 plików).
Wyjście: <katalog>/<arkusz>.png, raport.json (wzrost i obwody w cm, przenikanie w pozach, normalne, stopy) i skrót na ekranie;
  --ktx2 bierze pliki z packages/app/public/models/ktx2 (pnpm wypiek:ktx2), jak gra z ?tekstury=ktx2;
  --powtorka rysuje drugi raz w świeżej przeglądarce i liczy różne piksele.
Kody: 0 w porządku, 1 raport ma wady albo powtórka różni się, 2 zły argument albo bieg przerwany, 3 silnik odrzucił plik.`;

const QUALITIES = ["high", "medium", "low"] as const;
/** Bodies in one row: fewer make no comparison, more do not fit a readable picture. */
export const MAX_BODIES = 8;

/** The arguments, or a sentence saying what is wrong with them. */
export const parseArgs = (argv: readonly string[]): Args | string => {
  const values = new Map<string, string>();
  const flags = new Set<string>();
  const free: string[] = [];
  const TAKES = ["out", "arkusze", "dzis", "ciala", "skala", "jakosc", "cieniowanie", "ktx2"];
  const FLAGS = ["bez-raportu", "bez-podpisow", "powtorka"];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("--")) {
      free.push(a);
      continue;
    }
    const name = a.slice(2);
    if (FLAGS.includes(name)) flags.add(name);
    else if (TAKES.includes(name)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) return `--${name} bez wartości`;
      values.set(name, v);
    } else return `nieznana opcja ${a}`;
  }
  const list = (name: string): string[] => (values.get(name) ?? "").split(",").filter((s) => s !== "");
  if (free.length !== 1) return "podaj jeden plik postaci albo klucz obsady";
  const out = values.get("out");
  if (out === undefined) return "podaj --out <katalog>";
  const bodies = list("ciala");
  const today = values.get("dzis") ?? null;
  const asked = list("arkusze");
  const unknown = asked.filter((s) => !(SHEET_NAMES as readonly string[]).includes(s));
  if (unknown.length > 0) return `nieznany arkusz ${unknown.join(", ")}; są: ${SHEET_NAMES.join(", ")}`;
  const sheets = asked.length > 0 ? (asked as SheetName[]) : ([bodies.length > 0 ? "ciala" : today !== null ? "porownanie" : "szybki"] as SheetName[]);
  if (sheets.includes("porownanie") && today === null) return "arkusz porownanie wymaga --dzis <plik|klucz>";
  if (sheets.includes("ciala") && (bodies.length < 2 || bodies.length > MAX_BODIES)) return `arkusz ciala wymaga --ciala z 2–${MAX_BODIES} plikami`;
  const scale = values.has("skala") ? Number(values.get("skala")) : null;
  if (scale !== null && !(scale > 0 && Number.isFinite(scale))) return `zła skala ${values.get("skala")}`;
  const quality = (values.get("jakosc") ?? "high") as Args["quality"];
  if (!QUALITIES.includes(quality)) return `nieznana jakość ${quality}; są: ${QUALITIES.join(", ")}`;
  const ktx2 = (values.get("ktx2") ?? null) as Ktx2Format | null;
  if (ktx2 !== null && !KTX2_FORMATS.includes(ktx2)) return `nieznany format ${ktx2}; są: ${KTX2_FORMATS.join(", ")}`;
  const shadings = values.has("cieniowanie") ? list("cieniowanie") : ["gra"];
  for (const s of shadings) {
    const problem = shadingProblem(s);
    if (problem) return problem;
  }
  return { model: free[0]!, out, sheets, today, bodies, report: !flags.has("bez-raportu"), scale, shadings, quality, captions: !flags.has("bez-podpisow"), twice: flags.has("powtorka"), ktx2 };
};
