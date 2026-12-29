cd /home/user/SpinalTap/.claude/worktrees/mori-gra; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/model-bounds{-parts,,-poses}.test.ts tools/code-health > $1 2>&1; echo "KONIEC $?" >> $1
