S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees/ladowanie; cd $W; rm -f $S/ladowanie-fin.done
TS=0.384,0.4,0.417,0.434,0.45,0.467,0.484,0.5,0.533,0.567,0.6,0.633,0.667,0.7,0.733,0.767,0.8,0.833,0.867 FULL=true bash $S/ladowanie-unik.sh $W $S/ladowanie-unik-po.txt
TS=0.4,0.434,0.467,0.5,0.567,0.633,0.7,0.767,0.833 FULL=false bash $S/ladowanie-unik.sh $W $S/ladowanie-unik-po-dawny.txt
T=$(python3 -c "import json;print(' '.join(json.load(open('docs/mutacje/przewrot-ladowanie.json'))['testy']))")
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run $T > $S/ladowanie-rel3.log 2>&1; echo KONIEC $? >> $S/ladowanie-rel3.log
echo > $S/ladowanie-fin.done
