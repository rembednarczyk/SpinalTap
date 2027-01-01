cd /home/user/SpinalTap/.claude/worktrees/luk
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 840 pnpm exec vitest run $(cd packages/sim/test && grep -lE "systems/(traffic-yield|traffic-body-stretches|traffic-bodies|traffic-system|traffic-narrows)\"" *.test.ts | sed 's#^#packages/sim/test/#') packages/sim/test/traffic-narrows-drive.test.ts packages/sim/test/determinism.test.ts > /tmp/claude-0/s/999399459739/scratchpad/luk/testy2.log 2>&1; echo $? > /tmp/claude-0/s/999399459739/scratchpad/luk/testy2.kod
cd /tmp/claude-0/s/999399459739/scratchpad/luk
./m.sh r-zakr -93,325 1,2,3,4,5,6,7,8,9,10,11,12 60 60 -93,265
./m.sh r-cicha24 -188,152 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24
./m.sh r-miejsca1 "-340,-70;-438,-76;-105,-61;593,392;188,79;224,167;-361,67;456,-153;736,283" 1,2,3,4
./m.sh r-miejsca2 "912,437;872,740;876,642;733,739;-86,300;388,766;340,701;-394,-245" 1,2,3,4
PROB=100 /home/user/bin/seki-heavy ./s.sh r-sonda100
