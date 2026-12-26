/**
 * What a change in the sources means for a game that is already running: new shader texts can go into
 * it, everything else needs a build and a new start.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { createServer, type ViteDevServer } from "vite";

const SHADERS = "packages/engine/src/";
/** A whole shader; a piece of one is seen only through the wholes it goes into. */
const WHOLE = /\bvoid\s+main\s*\(/;
/** Names of constants at the top of a file that may hold a shader's text or a piece of it. */
const TEXT_NAME = /^[A-Z][A-Z0-9_]*$/;

const parse = (path: string, code: string): ts.SourceFile => ts.createSourceFile(path, code, ts.ScriptTarget.ES2023, true);

const textConstants = (file: ts.SourceFile): ts.VariableDeclaration[] =>
  file.statements.flatMap((s) => (ts.isVariableStatement(s) && (s.declarationList.flags & ts.NodeFlags.Const) !== 0 ? [...s.declarationList.declarations] : [])).filter((d) => ts.isIdentifier(d.name) && TEXT_NAME.test(d.name.text));

/** The file's code without its comments, its types and the shader text in its constants. */
export const codeOutsideText = (path: string, code: string): string => {
  const cuts: [number, number][] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddleOrTemplateTail(n)) {
      const from = n.getStart() + 1;
      const to = n.getEnd() - (ts.isTemplateHead(n) || ts.isTemplateMiddle(n) ? 2 : 1);
      if (/[;\n]/.test(code.slice(from, to))) cuts.push([from, to]);
    }
    n.forEachChild(visit);
  };
  for (const d of textConstants(parse(path, code))) if (d.initializer) visit(d.initializer);
  let rest = code;
  for (const [from, to] of cuts.sort((a, b) => b[0] - a[0])) rest = rest.slice(0, from) + rest.slice(to);
  return ts.transpileModule(rest, { compilerOptions: { removeComments: true, target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } }).outputText;
};

/** Everything the game is built from, tests aside: path → what tells a changed file. */
export interface Sources {
  readonly stamps: ReadonlyMap<string, string>;
  readonly code: ReadonlyMap<string, string>;
}

export const readSources = (root: string): Sources => {
  const listed = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z", "--", "packages", "pnpm-lock.yaml"], { cwd: root, maxBuffer: 1 << 28 }).toString().split("\0");
  const stamps = new Map<string, string>();
  const code = new Map<string, string>();
  for (const path of listed) {
    if (!path || /^packages\/[^/]+\/test\//.test(path)) continue;
    const s = statSync(join(root, path), { throwIfNoEntry: false });
    if (!s) continue;
    stamps.set(path, `${s.mtimeMs} ${s.size}`);
    if (path.startsWith(SHADERS) && path.endsWith(".ts")) code.set(path, readFileSync(join(root, path), "utf8"));
  }
  return { stamps, code };
};

/** Paths changed between the two in more than shader text. */
export const changedOutsideText = (was: Sources, is: Sources): string[] =>
  [...new Set([...was.stamps.keys(), ...is.stamps.keys()])].filter((path) => {
    if (was.stamps.get(path) === is.stamps.get(path)) return false;
    const [a, b] = [was.code.get(path), is.code.get(path)];
    return a === undefined || b === undefined || (a !== b && codeOutsideText(path, a) !== codeOutsideText(path, b));
  });

/** „plik NAZWA” → the shader's finished text, with every piece and number put in. */
export type Texts = ReadonlyMap<string, string>;

export interface TextReader {
  read(sources: Sources): Promise<Texts>;
  close(): Promise<void>;
}

const EXPORT = "__teksty";

export const openTextReader = async (root: string): Promise<TextReader> => {
  const server: ViteDevServer = await createServer({
    root,
    configFile: false,
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        name: "teksty-shaderow",
        enforce: "pre",
        transform(code, id) {
          if (!id.includes(`/${SHADERS}`) || !WHOLE.test(code)) return null;
          const names = textConstants(parse(id, code)).map((d) => (d.name as ts.Identifier).text);
          return `${code}\nexport const ${EXPORT} = { ${names.join(", ")} };\n`;
        },
      },
    ],
  });
  return {
    async read({ code }) {
      server.moduleGraph.invalidateAll();
      // Some shaders take their numbers from the map, which every tool installs first (ADR-0114).
      await server.ssrLoadModule("/tools/osm-import/src/tiles-install.ts");
      const texts = new Map<string, string>();
      for (const [path, source] of code) {
        if (!WHOLE.test(source)) continue;
        const module = await server.ssrLoadModule(`/${path}`);
        for (const [name, text] of Object.entries((module[EXPORT] ?? {}) as Record<string, unknown>)) if (typeof text === "string" && WHOLE.test(text)) texts.set(`${path.slice(SHADERS.length)} ${name}`, text);
      }
      return texts;
    },
    close: () => server.close(),
  };
};
