#!/bin/bash
# haki.sh "x,y" cztery haki: kabel 323/0, 323/1, 323/3, 333/1, 333/3
cd /home/user/SpinalTap/.claude/worktrees/patronka
python3 - "$@" <<'P'
import re,sys
p='packages/engine/src/renderer/mapcity/lantern-lines.ts'; s=open(p).read()
for t,h in zip(["320.8, 7.62","324.55, 8.62","333.51, 8.47","332.28, 6.31","346.22, 5.46","329.08, 5.39"],sys.argv[1:]):
    x,y=h.split(','); s,n=re.subn(r"\[[\d.]+, [\d.]+, (-7[12][\d.]*), "+re.escape(t),lambda m:f"[{x}, {y}, "+{"332":"-71.92","332.25":"-71.91","332.5":"-71.89","332.75":"-71.88","332.4":"-71.9"}.get(x,m[1])+f", {t}",s); assert n==1
open(p,'w').write(s)
P
rm -f /tmp/claude-0/s/999399459739/scratchpad/pm/patronka/kable.txt
VITEST_MAX_WORKERS=2 timeout 300 pnpm exec vitest run packages/engine/test/zz-kabel.test.ts packages/engine/test/zz-para.test.ts packages/engine/test/lantern-lines.test.ts 2>&1 | grep -E "AssertionError|passed"; cat /tmp/claude-0/s/999399459739/scratchpad/pm/patronka/kable.txt
