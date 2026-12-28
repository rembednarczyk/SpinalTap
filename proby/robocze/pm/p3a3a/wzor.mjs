import { registerHooks } from 'node:module';
import { writeFileSync } from 'node:fs';
registerHooks({ resolve(s, c, n) { if (/babylon$/.test(s)) return { url: 'data:text/javascript,export const Constants={},RawTexture=class{};', shortCircuit: true, format: 'module' }; return n(/^\.\.?\//.test(s) && !/\.\w+$/.test(s) ? s + '.ts' : s, c); } });
const m = await import('/home/user/SpinalTap/.claude/worktrees/malunek/packages/engine/src/npr/wall-wear-pattern.ts'); const t0 = performance.now(); const d = m.wearPattern(512); console.log((performance.now() - t0).toFixed(0), 'ms'); const t1 = performance.now(); m.wearPattern(256); console.log((performance.now() - t1).toFixed(0), 'ms 256'); writeFileSync('/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/wzor.raw', d);
