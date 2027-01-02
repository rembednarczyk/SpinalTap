#!/bin/bash
# kw-tr.sh "fps|way|v|share|up|" linie: najgorsza próba grupy, klatka po klatce
cd /home/user/SpinalTap/.claude/worktrees/kucanie; P=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
V_OUT=$P/kw-d$$.txt V_PRINT="$1" timeout 200 pnpm exec vitest run packages/engine/test/zz-kucwst.test.ts 2>&1 | grep -E "Error"; head -1 $P/kw-d$$.txt; awk '{for(i=1;i<=NF;i++) if($i=="kol" && ($(i+1)>4.5||$(i+2)>4.5)) f=NR} {l[NR]=$0} END{for(i=2;i<=NR;i++) if(i>f-'$2' && i<=f+2) print l[i]}' $P/kw-d$$.txt | cut -c1-240; rm -f $P/kw-d$$.txt; echo
