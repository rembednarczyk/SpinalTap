#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/okna2b; W=/home/user/SpinalTap/.claude/worktrees/okna2
/home/user/bin/seki-heavy ./build.sh $W $S/okna2b/dist-po 1
run(){ SIZES="$2" timeout 900 /home/user/bin/seki-heavy node m.mjs $W dist-po $1 2>&1 | tail -3; }
run po-a.json '[[667,375],[854,480],[1280,720]]'
run po-v.json '[[740,360],[932,430],[1024,768],[1920,1080]]'
run po-2.json '[[640,360],[800,360],[844,390],[915,412],[1366,768],[1536,864]]'
node filtr.mjs ../v-okna2/przed-2.json po-2.json po-2f.json
for f in po-a po-v po-2; do echo "$f $(node ../okna2-harness/table.mjs $f.json | tail -1)"; done
for p in "../okna2-harness/przed.json po-a.json" "../v-okna2/przed.json po-v.json" "../v-okna2/przed-2.json po-2f.json"; do echo "=== $p"; node ../v-okna2/worse.mjs $p | cut -c1-200; done
for p in "../okna2-harness/przed.json po-a.json" "../v-okna2/przed.json po-v.json" "../v-okna2/przed-2.json po-2f.json"; do echo "=== dalej $p"; node ../okna2b-worse-dalej.mjs $p | cut -c1-200; done > dalej.txt; grep '#' dalej.txt | sed 's/ [0-9]*$//' | awk '{print}' | sort | uniq -c
