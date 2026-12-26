VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1800 pnpm --dir /home/user/SpinalTap/.claude/worktrees/gen-fartuch mutate /tmp/claude-0/s/999399459739/scratchpad/e3f3/reszta.json --out /tmp/claude-0/s/999399459739/scratchpad/e3f3/mut-r > /tmp/claude-0/s/999399459739/scratchpad/e3f3/mut-r.log 2>&1
/home/user/bin/seki-heavy timeout 3500 bash /tmp/claude-0/s/999399459739/scratchpad/e3f3/razem.sh
cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch; /home/user/bin/seki-heavy timeout 2700 python3 -I tools/blender/garments/test/test_garments.py > /tmp/claude-0/s/999399459739/scratchpad/e3f3/garm.log 2>&1; echo "rc=$?" >> /tmp/claude-0/s/999399459739/scratchpad/e3f3/garm.log
echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/e3f3/lancuch.koniec
