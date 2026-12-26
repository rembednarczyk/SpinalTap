cd /home/user/SpinalTap/.claude/worktrees/plaszcz
/home/user/bin/seki-heavy timeout 800 python3 -I tools/blender/garments/test/test_chains.py 2>&1 | tail -15
/home/user/bin/seki-heavy timeout 800 python3 -I tools/blender/garments/test/test_garments.py 2>&1 | tail -15
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/sheet- 2>&1 | tail -8
echo KONIEC
