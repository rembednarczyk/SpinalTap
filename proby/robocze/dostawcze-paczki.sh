cd /home/user/SpinalTap/.claude/worktrees/dostawcze; export VITEST_MAX_WORKERS=2
ls packages/sim/test/{traffic,police,crash-pace,kairos-traffic,vehicle-traffic,lane-room,ground-readers,crowd,world-barriers,barrier,map-,street-,reckless,foot}*.test.ts 2>/dev/null | grep -v traffic-golden | grep -v van-line | split -l 14 - /tmp/claude-0/s/999399459739/scratchpad/dostawcze-p-
for f in /tmp/claude-0/s/999399459739/scratchpad/dostawcze-p-??; do timeout 900 /home/user/bin/seki-heavy pnpm exec vitest run $(cat $f) > $f.log 2>&1; echo "$f $? $(grep -E '^ +Tests ' $f.log) $(grep -c '×' $f.log)"; done
echo KONIEC
