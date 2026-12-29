cd /home/user/SpinalTap/.claude/worktrees/mori-gra; T=packages/engine/test
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run --maxWorkers=1 $T/{character-inspect,dead-hands,model-background-load,model-figure,model-release,pavilion-bake}.test.ts > $1 2>&1; echo "KONIEC $?" >> $1
