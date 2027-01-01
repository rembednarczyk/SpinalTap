cd /home/user/SpinalTap/.claude/worktrees/obchodzenie; S=/tmp/claude-0/s/999399459739/scratchpad/obchodzenie; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
rm -f $S/dalej.koniec $S/b6.koniec
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run $(cat $S/lista2.txt) > $S/partia-b.log 2>&1; echo "testy $?" > $S/dalej.status
timeout 1500 pnpm gates --only typecheck,lint --out $S/gates > $S/gates.log 2>&1; echo "bramki $?" >> $S/dalej.status; echo K > $S/dalej.koniec
