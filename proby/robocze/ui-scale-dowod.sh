cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch; S=/tmp/claude-0/s/999399459739/scratchpad; Z=packages/ui/src/scale/zones.css; T=e2e/ui-scale.spec.ts
r(){ bash tools/e2e.sh $T "$@" 2>&1 | grep -E "✓|✘|  [0-9]+ (passed|failed)|Array|^\+ |card|Error" | grep -v "^ *at " | head -14; }
pnpm -s build 2>&1 | tail -2; date -u +%T
echo "== nowa wersja, cały plik"; r; date -u +%T
echo "== dawna wersja, karta na komputerze"; cp $T $S/ui-scale-nowy.ts; git show HEAD:$T > $T; r -g "desktop: the contract card"; cp $S/ui-scale-nowy.ts $T; date -u +%T
echo "== zepsuty układ: karta za wysoko"; cp $Z $S/zones.zapas; sed -i 's/^\.debrief { top: 156px;/.debrief { top: 40px;/' $Z; git diff --stat -- $Z; pnpm -s build 2>&1 | tail -1; r -g "desktop: the contract card"; cp $S/zones.zapas $Z; date -u +%T; git status -s
