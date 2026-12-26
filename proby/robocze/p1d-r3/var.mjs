// Miejsce w kolejce po wariantach: build wersji g i jej kadry w jednym przydziale.
import { execSync } from 'node:child_process';
const w = '/home/user/SpinalTap/.claude/worktrees/farba', S = '/tmp/claude-0/s/999399459739/scratchpad/p1d-r3';
execSync('pnpm --filter @seki/app exec vite build', { cwd: w, stdio: 'ignore' });
execSync(`rm -r ${S}/dist2 && cp -r ${w}/packages/app/dist ${S}/dist2`); console.log('build g');
execSync(`node ${S}/raw.mjs ${S}/dist2 ${S}/out/g- "weather=rain&look=full,elewacje" 22 mega,prog,zdobienia,dachy,m0,rynek`, { stdio: 'inherit', cwd: S });
