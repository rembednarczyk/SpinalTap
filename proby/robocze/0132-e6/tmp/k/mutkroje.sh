cd /home/user/SpinalTap/.claude/worktrees/mori-atlas; S=/tmp/claude-0/s/999399459739/scratchpad; export SEKI_GLOWA=$S/0132-e6/tmp/k/glowa.vrm VITEST_MAX_WORKERS=2
for n in 1 2 3 4 5 6; do /home/user/bin/seki-heavy timeout 1500 pnpm mutate docs/mutacje/adr0132-e6-kroje.json --czesc $n/6 --out $S/0132-e6-kroje$n > $S/0132-e6-kroje$n.log 2>&1; done; echo k > $S/0132-e6-kroje.koniec
