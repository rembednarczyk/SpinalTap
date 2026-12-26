#!/bin/bash
# bs.sh <etykieta> <noc: kadry> [<dzien: kadry>] : build do dist, surowe kadry
cd /home/user/SpinalTap/.claude/worktrees/farba
/home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app exec vite build > /tmp/claude-0/s/999399459739/scratchpad/p1d-r3/build.log 2>&1; echo "build $?"
D=/home/user/SpinalTap/.claude/worktrees/farba/packages/app/dist
[ -n "$2" ] && /home/user/bin/seki-heavy timeout 900 node /tmp/claude-0/s/999399459739/scratchpad/p1d-r3/raw.mjs $D /tmp/claude-0/s/999399459739/scratchpad/p1d-r3/out/$1- "weather=rain&look=full,elewacje" 22 $2 2>&1 | grep -v klucze
[ -n "$3" ] && /home/user/bin/seki-heavy timeout 900 node /tmp/claude-0/s/999399459739/scratchpad/p1d-r3/raw.mjs $D /tmp/claude-0/s/999399459739/scratchpad/p1d-r3/out/$1d- "weather=clear&look=full,elewacje" 13 $3 2>&1 | grep -v klucze
echo koniec
