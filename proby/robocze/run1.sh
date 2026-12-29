cd /home/user/SpinalTap/.claude/worktrees/mori-gra
export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/engine/test/{model-bounds-poses,model-bounds,model-background-load,model-holes,model-variants,boots-ground}.test.ts > $1 2>&1
echo "KONIEC $?" >> $1
