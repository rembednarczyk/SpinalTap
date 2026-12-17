/**
 * The outline of a TypeScript file and one declaration by name, from the compiler's syntax tree,
 * so an agent reads a function instead of the whole file (context cost, 16.12).
 */
import ts from "typescript";

export interface Decl {
  readonly name: string;
  readonly kind: string;
  readonly from: number;
  readonly to: number;
  readonly depth: number;
}

/** Above this many matching declarations the answer is their list, to narrow with `Klasa.metoda`. */
export const MAX_MATCHES = 4;

const kindOf = (n: ts.Node): string | undefined => {
  if (ts.isFunctionDeclaration(n)) return "function";
  if (ts.isClassDeclaration(n)) return "class";
  if (ts.isInterfaceDeclaration(n)) return "interface";
  if (ts.isTypeAliasDeclaration(n)) return "type";
  if (ts.isEnumDeclaration(n)) return "enum";
  if (ts.isMethodDeclaration(n) || ts.isMethodSignature(n)) return "method";
  if (ts.isConstructorDeclaration(n)) return "constructor";
  if (ts.isGetAccessor(n) || ts.isSetAccessor(n)) return "accessor";
  if (ts.isPropertyDeclaration(n) || ts.isPropertySignature(n)) return "property";
  if (ts.isVariableStatement(n)) return "const";
  if (ts.isModuleDeclaration(n)) return "namespace";
  return undefined;
};

const nameOf = (n: ts.Node, sf: ts.SourceFile): string => {
  if (ts.isVariableStatement(n)) return n.declarationList.declarations.map((d) => d.name.getText(sf)).join(", ");
  if (ts.isConstructorDeclaration(n)) return "constructor";
  const named = n as ts.Node & { name?: ts.Node };
  return named.name ? named.name.getText(sf) : "default";
};

/** Top-level declarations and the members of classes, interfaces and namespaces, in file order. */
export const outline = (path: string, text: string): Decl[] => {
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const line = (pos: number): number => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const out: Decl[] = [];
  const visit = (nodes: readonly ts.Node[], depth: number, prefix: string): void => {
    for (const n of nodes) {
      const kind = kindOf(n);
      if (!kind) continue;
      const name = nameOf(n, sf);
      out.push({ name: prefix + name, kind, from: line(n.getStart(sf, true)), to: line(n.getEnd()), depth });
      if (ts.isClassDeclaration(n) || ts.isInterfaceDeclaration(n)) visit(n.members, depth + 1, `${name}.`);
      if (ts.isModuleDeclaration(n) && n.body && ts.isModuleBlock(n.body)) visit(n.body.statements, depth + 1, `${name}.`);
    }
  };
  visit(sf.statements, 0, "");
  return out;
};

/** Declarations named `query`: exactly (`Klasa.metoda` or a bare name, also one name of `const a, b`). */
export const find = (decls: readonly Decl[], query: string): Decl[] =>
  decls.filter((d) => {
    if (d.name === query) return true;
    const last = d.name.slice(d.name.lastIndexOf(".") + 1);
    return !query.includes(".") && (last === query || last.split(", ").includes(query));
  });

export interface Answer {
  readonly lines: string[];
  readonly code: number;
}

/** The outline (no query), or each matching declaration as `plik:od-do` and its numbered lines. */
export const answer = (file: string, text: string, query?: string): Answer => {
  const decls = outline(file, text);
  if (query === undefined) {
    return { lines: decls.map((d) => `${"  ".repeat(d.depth)}${d.from}-${d.to} ${d.kind} ${d.name}`), code: 0 };
  }
  const hits = find(decls, query);
  if (hits.length === 0) return { lines: [`kod: brak deklaracji „${query}” w ${file} (spis: pnpm kod ${file})`], code: 1 };
  if (hits.length > MAX_MATCHES) {
    return { lines: [`kod: ${hits.length} deklaracji „${query}”, zawęź (Klasa.metoda):`, ...hits.map((d) => `${d.from}-${d.to} ${d.kind} ${d.name}`)], code: 1 };
  }
  const src = text.split("\n");
  const lines: string[] = [];
  for (const d of hits) {
    lines.push(`${file}:${d.from}-${d.to}`);
    for (let i = d.from; i <= d.to; i++) lines.push(`${i}\t${src[i - 1] ?? ""}`);
  }
  return { lines, code: 0 };
};
