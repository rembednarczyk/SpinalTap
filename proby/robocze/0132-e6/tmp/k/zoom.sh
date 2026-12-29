D=/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/character-preview/src
cp /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/zoom.ts $D/k-zoom.tmp.ts; cd $D
/home/user/bin/seki-heavy timeout 400 node k-zoom.tmp.ts "$@" 2>&1 | tail -5; rm -f $D/k-zoom.tmp.ts
