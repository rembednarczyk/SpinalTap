import { createRequire } from 'node:module'; import { readFileSync, existsSync } from 'node:fs'; import { join } from 'node:path';
const { TraceMap, originalPositionFor } = createRequire('/home/user/SpinalTap/.claude/worktrees/klatki/node_modules/.pnpm/@jridgewell+trace-mapping@0.3.31/node_modules/@jridgewell/trace-mapping/package.json')('@jridgewell/trace-mapping');
const mapy = new Map();
/** Miejsce w źródle: plik:linia dla miejsca w dist (linia i kolumna od 0). */
export const zrodlo = (dist, url, line, col) => { const f = url.replace(/^.*\/assets\//, ''); if (!f.endsWith('.js')) return f || '(silnik)';
  if (!mapy.has(f)) { const p = join(dist, 'assets', f + '.map'); mapy.set(f, existsSync(p) ? new TraceMap(readFileSync(p, 'utf8')) : null); }
  const m = mapy.get(f), o = m && originalPositionFor(m, { line: line + 1, column: Math.max(0, col), bias: 1 });
  return o?.source ? `${o.source.replace(/^(\.\.\/)+/, '').replace(/node_modules\/.*node_modules\//, 'nm/').replace(/^.*packages\//, '')}:${o.line}` : `${f}:${line + 1}`; };
