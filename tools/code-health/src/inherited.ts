import { readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import ts from "typescript";
import { resolveImport } from "../../test-related/src/graph";
import { parseSource, sourceDirs, sources } from "./classes";

/**
 * The fields a type takes from others of the repository (G-2013): `interface A extends B`, `type A = B & {…}`,
 * `class A extends B`. Without them fields moved to a base leave the count and stay in the type. A name is followed
 * as the compiler does, through imports and barrels; a type from outside the repository gives none.
 */
export interface Repo {
  /** The source files, as paths from the root. */
  readonly files: ReadonlySet<string>;
  readonly read: (path: string) => string;
  /** The files parsed so far. */
  readonly modules: Map<string, Module>;
}

type Declaration = ts.InterfaceDeclaration | ts.TypeAliasDeclaration | ts.ClassLikeDeclaration;
interface From {
  readonly spec: string;
  readonly name: string;
}
interface Module {
  /** An interface may be declared in more parts than one. */
  readonly declared: ReadonlyMap<string, readonly Declaration[]>;
  readonly imported: ReadonlyMap<string, From>;
  /** `export { a as b } from "x"`; without `from` the name stands for one of this file. */
  readonly passed: ReadonlyMap<string, { readonly spec: string | null; readonly name: string }>;
  readonly stars: readonly string[];
}

export const repoOf = (files: ReadonlyMap<string, string>): Repo => ({ files: new Set(files.keys()), read: (p) => files.get(p) ?? "", modules: new Map() });

/** The sources of `packages` and `tools` under `root`, read when a name leads to them. */
export const diskRepo = (root: string): Repo => ({
  files: new Set(sourceDirs(root).flatMap((dir) => sources(join(root, dir))).map((f) => relative(root, f).split(sep).join("/"))),
  read: (p) => readFileSync(join(root, p), "utf8"),
  modules: new Map(),
});

const isFunction = (e: ts.Expression | undefined): boolean => !!e && (ts.isArrowFunction(e) || ts.isFunctionExpression(e));

/** The fields of a class written in it: its properties, but those holding a function, and the constructor's `private x: X`. */
export const classMembers = (c: ts.ClassLikeDeclaration): readonly ts.NamedDeclaration[] => [
  ...c.members.filter((m) => ts.isPropertyDeclaration(m) && !isFunction(m.initializer)),
  ...(c.members.find(ts.isConstructorDeclaration)?.parameters.filter((p) => p.modifiers?.length) ?? []),
];

/** The members of a type written in place: a literal, or the literals of an intersection. */
export const literalMembers = (t: ts.TypeNode): readonly ts.NamedDeclaration[] => {
  if (ts.isTypeLiteralNode(t)) return t.members;
  if (ts.isParenthesizedTypeNode(t)) return literalMembers(t.type);
  return ts.isIntersectionTypeNode(t) ? t.types.flatMap(literalMembers) : [];
};

/** A member's name; an index or a call signature has none and stands by its kind. */
const nameOf = (m: ts.NamedDeclaration): string => {
  const name = m.name;
  return name && (ts.isIdentifier(name) || ts.isStringLiteralLike(name) || ts.isPrivateIdentifier(name) || ts.isNumericLiteral(name)) ? name.text : `(${m.kind})`;
};

const moduleOf = (repo: Repo, path: string): Module => {
  const known = repo.modules.get(path);
  if (known) return known;
  const declared = new Map<string, Declaration[]>();
  const imported = new Map<string, From>();
  const passed = new Map<string, { spec: string | null; name: string }>();
  const stars: string[] = [];
  const specOf = (n: ts.ImportDeclaration | ts.ExportDeclaration): string | null => (n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier) ? n.moduleSpecifier.text : null);
  for (const s of parseSource(path, repo.read(path)).statements) {
    if ((ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s) || ts.isClassDeclaration(s)) && s.name) declared.set(s.name.text, [...(declared.get(s.name.text) ?? []), s]);
    else if (ts.isImportDeclaration(s)) {
      const list = s.importClause?.namedBindings;
      if (list && ts.isNamedImports(list)) for (const e of list.elements) imported.set(e.name.text, { spec: specOf(s)!, name: (e.propertyName ?? e.name).text });
    } else if (ts.isExportDeclaration(s)) {
      if (!s.exportClause) stars.push(specOf(s)!);
      else if (ts.isNamedExports(s.exportClause)) for (const e of s.exportClause.elements) passed.set(e.name.text, { spec: specOf(s), name: (e.propertyName ?? e.name).text });
    }
  }
  const module = { declared, imported, passed, stars };
  repo.modules.set(path, module);
  return module;
};

interface Found {
  readonly path: string;
  readonly nodes: readonly Declaration[];
}

/** What `name` stands for in the file `path`: `outside`, for a file that imports it from there. */
const find = (repo: Repo, path: string, name: string, outside: boolean, seen: ReadonlySet<string> = new Set()): Found | null => {
  const key = `${path}#${name}#${outside}`;
  if (seen.has(key)) return null;
  const on = new Set([...seen, key]);
  const { declared, imported, passed, stars } = moduleOf(repo, path);
  const follow = (spec: string, wanted: string): Found | null => {
    const to = resolveImport(path, spec, repo.files);
    return to === null ? null : find(repo, to, wanted, true, on);
  };
  const as = outside ? passed.get(name) : undefined;
  if (as) return as.spec === null ? find(repo, path, as.name, false, on) : follow(as.spec, as.name);
  const nodes = declared.get(name);
  if (nodes) return { path, nodes };
  const from = outside ? undefined : imported.get(name);
  if (from) return follow(from.spec, from.name);
  if (outside) for (const spec of stars) {
    const found = follow(spec, name);
    if (found) return found;
  }
  return null;
};

/** The string literals of a type: the keys of `Omit` and `Pick`. */
const keysOf = (t: ts.TypeNode | undefined): readonly string[] => {
  if (t && ts.isUnionTypeNode(t)) return t.types.flatMap(keysOf);
  return t && ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal) ? [t.literal.text] : [];
};

/** The names of the fields of a type written in the file `path`. */
const fieldsOf = (repo: Repo, path: string, t: ts.TypeNode, seen: ReadonlySet<string>): ReadonlySet<string> => {
  if (ts.isParenthesizedTypeNode(t)) return fieldsOf(repo, path, t.type, seen);
  if (ts.isIntersectionTypeNode(t)) return new Set(t.types.flatMap((u) => [...fieldsOf(repo, path, u, seen)]));
  if (ts.isTypeLiteralNode(t)) return new Set(t.members.map(nameOf));
  // `extends B<X>` in a heritage clause and `B<X>` elsewhere.
  const name = ts.isExpressionWithTypeArguments(t) ? t.expression : ts.isTypeReferenceNode(t) ? t.typeName : null;
  if (name === null || !ts.isIdentifier(name)) return new Set();
  const [of, keys] = (t as ts.NodeWithTypeArguments).typeArguments ?? [];
  const found = find(repo, path, name.text, false);
  if (found) return declaredFields(repo, found, seen);
  if (!of) return new Set();
  if (["Readonly", "Partial", "Required"].includes(name.text)) return fieldsOf(repo, path, of, seen);
  if (name.text === "Pick") return new Set(keysOf(keys));
  if (name.text !== "Omit") return new Set();
  const left = new Set(fieldsOf(repo, path, of, seen));
  for (const key of keysOf(keys)) left.delete(key);
  return left;
};

/** The parts of an intersection that are no literals. */
const namedParts = (t: ts.TypeNode): readonly ts.TypeNode[] => {
  if (ts.isParenthesizedTypeNode(t)) return namedParts(t.type);
  if (ts.isIntersectionTypeNode(t)) return t.types.flatMap(namedParts);
  return ts.isTypeLiteralNode(t) ? [] : [t];
};

/** The types a declaration builds on: the clause `extends`, or the parts of an intersection; one name alone (`type A = B`) is another name of that type. */
const basesOf = (d: Declaration): readonly ts.TypeNode[] => {
  if (ts.isTypeAliasDeclaration(d)) return ts.isIntersectionTypeNode(d.type) ? namedParts(d.type) : [];
  return d.heritageClauses?.filter((c) => c.token === ts.SyntaxKind.ExtendsKeyword).flatMap((c) => c.types) ?? [];
};

const ownMembers = (d: Declaration): readonly ts.NamedDeclaration[] => {
  if (ts.isInterfaceDeclaration(d)) return d.members;
  return ts.isTypeAliasDeclaration(d) ? literalMembers(d.type) : classMembers(d);
};

const keyOf = (path: string, d: Declaration | undefined): string => `${path}#${d?.name?.text ?? ""}`;

const declaredFields = (repo: Repo, { path, nodes }: Found, seen: ReadonlySet<string>): ReadonlySet<string> => {
  const key = keyOf(path, nodes[0]);
  // A circle of types ends at the type it began with.
  if (seen.has(key)) return new Set();
  const on = new Set([...seen, key]);
  return new Set(nodes.flatMap((n) => (ts.isTypeAliasDeclaration(n) ? [...fieldsOf(repo, path, n.type, on)] : [...ownMembers(n).map(nameOf), ...basesOf(n).flatMap((b) => [...fieldsOf(repo, path, b, on)])])));
};

/**
 * The names of the fields the parts of a type of the file `path` take from their bases and do not write themselves.
 * None when one base has every name: the type only narrows it (`type Walker = Entity & { npcAi: NpcAi }`), and the
 * base's own count holds them.
 */
export const inheritedFields = (repo: Repo, path: string, parts: readonly Declaration[]): ReadonlySet<string> => {
  const own = new Set(parts.flatMap(ownMembers).map(nameOf));
  const bases = parts.flatMap(basesOf).map((b) => fieldsOf(repo, path, b, new Set([keyOf(path, parts[0])])));
  const names = new Set(bases.flatMap((b) => [...b]));
  if (bases.some((b) => [...own, ...names].every((n) => b.has(n)))) return new Set();
  for (const n of own) names.delete(n);
  return names;
};
