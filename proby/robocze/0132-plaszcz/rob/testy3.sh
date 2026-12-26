cd /home/user/SpinalTap/.claude/worktrees/plaszcz; export VITEST_MAX_WORKERS=2
for t in chains garments gcard wzor; do echo "== $t"; /home/user/bin/seki-heavy timeout 800 python3 -I tools/blender/garments/test/test_$t.py 2>&1 | tail -12; done
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/sheet- tools/character-preview/test tools/code-health 2>&1 | tail -30
/home/user/bin/seki-heavy timeout 400 pnpm exec tsc --noEmit -p packages/engine 2>&1 | tail -5; echo tsc-engine
/home/user/bin/seki-heavy timeout 400 pnpm exec tsc --noEmit -p tools/character-preview 2>&1 | tail -5; echo tsc-preview
echo KONIEC
