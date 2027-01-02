cd /home/user/SpinalTap/.claude/worktrees/seki-testy-ci
while kill -0 25291 2>/dev/null; do sleep 3; done
/home/user/bin/seki-heavy timeout 900 /tmp/claude-0/s/999399459739/scratchpad/testy-seki/cpu.sh
/home/user/bin/seki-heavy timeout 900 /tmp/claude-0/s/999399459739/scratchpad/testy-seki/czasy.sh /tmp/claude-0/s/999399459739/scratchpad/testy-seki/czasy3.txt tools/blender/garments/test/test_coat.py tools/blender/garments/test/test_whole.py:Steps tools/blender/garments/test/test_built.py tools/blender/characters/test/test_head.py
VITEST_MAX_WORKERS=2 timeout 3000 pnpm mutate docs/mutacje/g2399.json --out /tmp/claude-0/s/999399459739/scratchpad/testy-seki/mut1 > /tmp/claude-0/s/999399459739/scratchpad/testy-seki/mut1.log 2>&1
echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/testy-seki/lancuch.koniec
