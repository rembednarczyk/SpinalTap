import { readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import ts from "typescript";
import { parseSource, sources } from "./classes";
import { type Repo, classMembers, diskRepo, inheritedFields, literalMembers, repoOf } from "./inherited";

/**
 * Where responsibilities gather once the methods of a class are held (ADR-0031, the hunt of 22.12): the fields of
 * a class, the fields of an interface, the code a module runs when it loads and the modules a file knows. One
 * parse of a file gives all four; `compareBaseline` holds them to `test/god-measures-baseline.json`.
 */

/** Fields of a class: its properties, but those holding a function, and the constructor's `private x: X`; with those of its base classes of the repository (`inherited.ts`, G-2013). */
export const CLASS_FIELD_LIMIT = 20;
/** Members of an interface or of an intersection of types with those of its bases of the repository (`inherited.ts`, G-2013), or of the literal of a type alias. A name of one type alone (`type A = B`) has none of its own. */
export const INTERFACE_FIELD_LIMIT = 25;
/** Lines a module runs at its top level: no imports, declarations, functions and data (`runs`). */
export const MODULE_LINE_LIMIT = 120;
/** Different modules a file imports, types too; `export … from` is a list of names, not knowledge. */
export const IMPORT_LIMIT = 40;

export const MEASURES = ["classFields", "interfaceFields", "moduleLines", "imports"] as const;
export type MeasureName = (typeof MEASURES)[number];

/** Values by `path#Name` (a class, an interface) or by `path` (a module). */
export type Sizes = Readonly<Record<MeasureName, Readonly<Record<string, number>>>>;

export const LIMITS: Readonly<Record<MeasureName, number>> = {
  classFields: CLASS_FIELD_LIMIT,
  interfaceFields: INTERFACE_FIELD_LIMIT,
  moduleLines: MODULE_LINE_LIMIT,
  imports: IMPORT_LIMIT,
};

/** Tables of data written as an interface: a new row is new content, not a new responsibility. */
export const DATA_INTERFACES: readonly string[] = [
  // Every event of the game and its payload.
  "packages/core/src/events/domain-events.ts#DomainEvents",
  // The features a recipe of a landmark may ask for, most of them optional.
  "packages/engine/src/renderer/mapcity/landmarks/recipe-types.ts#Tier",
];

/** Tables of data built by calls (`yard(…)`, `lazyArray(…)`): the places of the city and the corrections of its map. */
export const DATA_MODULES = /^(packages\/sim\/src\/content\/|tools\/osm-import\/src\/corrections[^/]*\.ts$)/;

/** Whether an initializer runs something as the module loads: a call or `new` outside a function, a class, an object, an array and a template, which are declarations and data. */
const runs = (e: ts.Node): boolean => {
  if (ts.isFunctionLike(e) || ts.isClassExpression(e) || ts.isObjectLiteralExpression(e) || ts.isArrayLiteralExpression(e) || ts.isTemplateExpression(e)) return false;
  return ts.isCallExpression(e) || ts.isNewExpression(e) || ts.isAwaitExpression(e) || (ts.forEachChild(e, (c) => runs(c) || undefined) ?? false);
};

/** What of a top-level statement runs as the module loads. */
const running = (s: ts.Statement): readonly ts.Node[] => {
  if (ts.isVariableStatement(s)) return s.declarationList.declarations.filter((d) => d.initializer && runs(d.initializer));
  if (ts.isExportAssignment(s)) return runs(s.expression) ? [s] : [];
  const declaration =
    ts.isImportDeclaration(s) || ts.isExportDeclaration(s) || ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) ||
    ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s) || ts.isEnumDeclaration(s) || ts.isModuleDeclaration(s);
  return declaration ? [] : [s];
};

/** Lines with code in a piece of the text: blank ones and comments do not count, as in ESLint's limits. */
const codeLines = (text: string): number => text.split("\n").filter((l) => !/^\s*($|\/\/|\/\*|\*)/.test(l)).length;

const importOf = (n: ts.Node): ts.Node | undefined => {
  if (ts.isImportDeclaration(n)) return n.moduleSpecifier;
  if (ts.isImportTypeNode(n)) return ts.isLiteralTypeNode(n.argument) ? n.argument.literal : undefined;
  return ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword ? n.arguments[0] : undefined;
};

/** All four measures of one file's text, small values too; bases in other files count when `repo` has them. */
export const measureFile = (path: string, text: string, repo: Repo = repoOf(new Map([[path, text]]))): Sizes => {
  const source = parseSource(path, text);
  const classes: Record<string, number> = {};
  const interfaces: Record<string, number> = {};
  const imports = new Set<string>();
  // An interface declared in two parts is one interface.
  const parts = new Map<string, (ts.InterfaceDeclaration | ts.TypeAliasDeclaration)[]>();
  const visit = (n: ts.Node): void => {
    if (ts.isClassLike(n) && n.name) classes[`${path}#${n.name.text}`] = (classes[`${path}#${n.name.text}`] ?? 0) + classMembers(n).length + inheritedFields(repo, path, [n]).size;
    if (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) parts.set(n.name.text, [...(parts.get(n.name.text) ?? []), n]);
    const module = importOf(n);
    if (module && ts.isStringLiteralLike(module)) imports.add(module.text);
    ts.forEachChild(n, visit);
  };
  visit(source);
  for (const [name, all] of parts) {
    const own = all.reduce((n, p) => n + (ts.isInterfaceDeclaration(p) ? p.members : literalMembers(p.type)).length, 0);
    interfaces[`${path}#${name}`] = own + inheritedFields(repo, path, all).size;
  }
  const lines = source.statements.flatMap(running).reduce((sum, n) => sum + codeLines(text.slice(n.getStart(source), n.end)), 0);
  return { classFields: classes, interfaceFields: interfaces, moduleLines: { [path]: lines }, imports: { [path]: imports.size } };
};

const isData = (measure: MeasureName, key: string): boolean =>
  (measure === "interfaceFields" && DATA_INTERFACES.includes(key)) || (measure === "moduleLines" && DATA_MODULES.test(key));

const build = (of: (measure: MeasureName) => [string, number][]): Sizes => {
  const entries = MEASURES.map((m) => [m, Object.fromEntries(of(m).sort(([a, n], [b, k]) => k - n || a.localeCompare(b)))]);
  return Object.fromEntries(entries) as Record<MeasureName, Record<string, number>>;
};

/** What is over its limit in these files' sizes, largest first, without the tables of data. */
export const overLimits = (files: readonly Sizes[]): Sizes =>
  build((m) => files.flatMap((f) => Object.entries(f[m])).filter(([key, n]) => n > LIMITS[m] && !isData(m, key)));

/** What is over its limit under these directories (paths from `root`). */
export const measureDirs = (root: string, dirs: readonly string[], repo = diskRepo(root)): Sizes =>
  overLimits(dirs.flatMap((dir) => sources(join(root, dir))).map((file) => measureFile(relative(root, file).split(sep).join("/"), readFileSync(file, "utf8"), repo)));

/** Every difference between what was found and the baseline, one line each; none when they are the same. */
export const compareBaseline = (found: Sizes, baseline: Sizes): string[] =>
  MEASURES.flatMap((m) => {
    const keys = [...new Set([...Object.keys(found[m]), ...Object.keys(baseline[m])])];
    return keys.flatMap((key) => {
      const n = found[m][key];
      const held = baseline[m][key];
      if (n === held) return [];
      if (n !== undefined && n > (held ?? LIMITS[m])) return [`${key}: ${m} ${n}, limit ${LIMITS[m]}, baseline ${held ?? "none"}; it grew, split it (ADR-0031)`];
      return [`${key}: ${m} ${n ?? `within ${LIMITS[m]}`}, baseline ${held}; it fell, lower the baseline (GOD_BASELINE=update, README)`];
    });
  });

/** The baseline to write: what was found, but nothing above `before` (main's baseline; `null` when it has none yet), so an update never raises it. */
export const nextBaseline = (found: Sizes, before: Sizes | null): Sizes =>
  before === null
    ? found
    : build((m) => Object.entries(found[m]).flatMap(([key, n]) => (before[m][key] === undefined ? [] : [[key, Math.min(n, before[m][key])] as [string, number]])));
