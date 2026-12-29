/**
 * The types behind `--auto-linie`: the checker of a file's own `tsconfig.json`, and whether a mutated
 * file still passes it. A mutation the type check refuses never reaches the gates, so no test has to
 * hold it (Stryker's `CompileError`); a run of the tests would strip its types and call it caught or not.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";

export interface Typed {
  /** Read it before the first `refuses`: the service then reuses its nodes for the mutated text. */
  readonly file: ts.SourceFile;
  /** Null: no `tsconfig.json` takes the file. */
  readonly checker: ts.TypeChecker | null;
  /** The first new error the source gives in this file, but for those in the range `dead`; null: none. */
  refuses(source: string, dead?: readonly [number, number]): string | null;
}

/**
 * Errors about style, not types: an unused name (6133, 6138, 6192, 6196, 6198), code no longer reached
 * (7027), a comparison or a value always of one kind (2367, 2872, 2873).
 */
const STYLE = new Set([6133, 6138, 6192, 6196, 6198, 7027, 2367, 2872, 2873]);

const configOf = (root: string, path: string): string | null => {
  for (let dir = dirname(join(root, path)); dir.length > root.length; dir = dirname(dir)) if (existsSync(join(dir, "tsconfig.json"))) return join(dir, "tsconfig.json");
  return null;
};

const alone = (path: string, source: string): ts.SourceFile => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

const syntaxError = (path: string, source: string): string | null => {
  const made = alone(path, source) as ts.SourceFile & { readonly parseDiagnostics?: readonly ts.Diagnostic[] };
  const first = made.parseDiagnostics?.[0];
  return first ? ts.flattenDiagnosticMessageText(first.messageText, " ") : null;
};

/** One project's language service over the disk, with the texts of `texts` (absolute path) in place of the files. */
const serviceOf = (config: string, texts: ReadonlyMap<string, { text: string; version: number }>): { service: ts.LanguageService; files: ReadonlySet<string> } => {
  const parsed = ts.parseJsonConfigFileContent(ts.readConfigFile(config, ts.sys.readFile).config, ts.sys, dirname(config));
  const host: ts.LanguageServiceHost = {
    getCompilationSettings: () => parsed.options,
    getScriptFileNames: () => parsed.fileNames,
    getScriptVersion: (f) => String(texts.get(f)?.version ?? 0),
    getScriptSnapshot: (f) => {
      const text = texts.get(f)?.text ?? (existsSync(f) ? readFileSync(f, "utf8") : undefined);
      return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text);
    },
    getCurrentDirectory: () => dirname(config),
    getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
    realpath: ts.sys.realpath!,
  };
  return { service: ts.createLanguageService(host), files: new Set(parsed.fileNames) };
};

/** The typed view of each file of `sources` (path from the root → text), the other files from the checkout. */
export const typedFiles = (root: string, sources: ReadonlyMap<string, string>): ((path: string) => Typed) => {
  const texts = new Map([...sources].map(([p, text]) => [join(root, p), { text, version: 1 }]));
  const services = new Map<string, ReturnType<typeof serviceOf>>();
  let version = 1;
  return (path) => {
    const at = join(root, path);
    const source = sources.get(path)!;
    const config = configOf(root, path);
    const project = config ? (services.get(config) ?? serviceOf(config, texts)) : null;
    if (config && project) services.set(config, project);
    const program = project?.files.has(at) ? project.service.getProgram() : undefined;
    const file = program?.getSourceFile(at);
    if (!project || !program || !file) return { file: alone(path, source), checker: null, refuses: (s) => syntaxError(path, s) };
    const inside = (at: number | undefined, dead?: readonly [number, number]): boolean => dead !== undefined && at !== undefined && at >= dead[0] && at < dead[1];
    const errors = (dead?: readonly [number, number]): string[] => project.service.getSemanticDiagnostics(at).filter((d) => !STYLE.has(d.code) && !inside(d.start, dead)).map((d) => `TS${d.code} ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
    let own: string[] | null = null;
    return {
      file,
      checker: program.getTypeChecker(),
      refuses: (mutated, dead) => {
        const syntax = syntaxError(path, mutated);
        if (syntax) return syntax;
        own ??= errors();
        texts.set(at, { text: mutated, version: ++version });
        try {
          const left = [...own];
          return errors(dead).find((e) => !(left.includes(e) && left.splice(left.indexOf(e), 1))) ?? null;
        } finally {
          texts.set(at, { text: source, version: ++version });
        }
      },
    };
  };
};
