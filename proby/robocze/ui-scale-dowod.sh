cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch; S=/tmp/claude-0/s/999399459739/scratchpad; Z=packages/ui/src/scale/zones.css; T=e2e/ui-scale.spec.ts
r(){ timeout 1000 bash tools/e2e.sh $T "$@" 2>&1 | grep -E "✓|✘|  [0-9]+ (passed|failed)|^ +\+ |Error:" | head -14; date -u +%T; }
date -u +%T; echo "== nowa wersja, cały plik"; r
echo "== zepsuty układ: karta za wysoko"; cp $Z $S/zones.zapas; sed -i 's/^\.debrief { top: 156px;/.debrief { top: 40px;/' $Z; git diff --stat -- $Z | tail -1; pnpm -s build 2>&1 | tail -1; r -g "desktop: the contract card"; cp $S/zones.zapas $Z; git status -s
