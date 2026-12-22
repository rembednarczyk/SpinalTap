import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { beside, decodeRgb, encodeRgb } from "../image.ts";
import { type Page, type Version, pageName, planPages } from "./plan.ts";

export interface SetSpec {
  readonly a: string;
  readonly b: string;
  /** Sheets without a fault, and the same sheets with one: the control pages. */
  readonly clean: string;
  readonly faulty: string;
  readonly out: string;
  readonly key: string;
  readonly seed: number;
}

export interface Key {
  readonly seed: number;
  readonly folders: Readonly<Record<Version, string>>;
  readonly pages: readonly (Page & { readonly page: string; readonly sha256: string })[];
}

const INSTRUCTIONS = `# Ślepa ocena

Każda strona \`NN.png\` ma dwa obrazy: lewy (L) i prawy (P). Oglądaj strony po kolei i oceniaj każdą osobno.
Część stron to strony kontrolne. Nie szukaj plików spoza tego katalogu.

Odpowiedzi wpisz do \`odpowiedzi.json\` (na każdej stronie oba pola):
- \`lepszy\`: \`L\`, \`P\` albo \`remis\`, gdy nie widzisz różnicy na korzyść żadnego;
- \`wada\`: strona z usterką bryły, tekstury albo pozy (\`L\` albo \`P\`), a gdy usterki nie ma, \`brak\`.
`;

const pngs = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".png")).sort() : []);

/** Writes the set for the judges and the key apart from it; the names of the pages, or a sentence on what is wrong. */
export const makeSet = (spec: SetSpec): readonly string[] | string => {
  const [out, key] = [resolve(spec.out), resolve(spec.key)];
  const inside = relative(out, key);
  if (!inside.startsWith(`..${sep}`)) return `klucz ${spec.key} leży w katalogu zestawu; podaj miejsce poza nim`;
  if (existsSync(out) && readdirSync(out).length > 0) return `katalog ${spec.out} nie jest pusty`;
  const second = new Set(pngs(spec.b));
  const pairs = pngs(spec.a).filter((f) => second.has(f));
  const clean = pngs(spec.clean);
  const faults = pngs(spec.faulty).filter((f) => clean.includes(f));
  if (pairs.length === 0) return `${spec.a} i ${spec.b} nie mają PNG o tej samej nazwie`;
  if (clean.length === 0 || faults.length === 0) return `brak arkuszy kontrolnych: ${spec.clean} i ${spec.faulty} muszą mieć PNG o tej samej nazwie`;
  const folders: Record<Version, string> = { a: spec.a, b: spec.b, czysty: spec.clean, wada: spec.faulty };
  const read = (v: Version, name: string) => decodeRgb(readFileSync(join(folders[v], name)));
  mkdirSync(out, { recursive: true });
  mkdirSync(dirname(key), { recursive: true });
  const pages = planPages(pairs, faults, clean, spec.seed).map((p, i) => {
    const png = encodeRgb(beside(read(p.left, p.name), read(p.right, p.name)));
    writeFileSync(join(out, pageName(i)), png);
    return { page: pageName(i), ...p, sha256: createHash("sha256").update(png).digest("hex") };
  });
  writeFileSync(join(out, "instrukcja.md"), INSTRUCTIONS);
  writeFileSync(join(out, "odpowiedzi.json"), `${JSON.stringify(Object.fromEntries(pages.map((p) => [p.page, { lepszy: "", wada: "", uwagi: "" }])), null, 1)}\n`);
  writeFileSync(key, `${JSON.stringify({ seed: spec.seed, folders, pages } satisfies Key, null, 1)}\n`);
  return pages.map((p) => p.page);
};
