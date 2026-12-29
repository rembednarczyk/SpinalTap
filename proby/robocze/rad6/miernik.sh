#!/bin/bash
# miernik.sh <worktree> <etykieta>: wezwania z miernika #2175 (76)
S=/tmp/claude-0/s/999399459739/scratchpad; cd $1; export VITEST_MAX_WORKERS=2
cp $S/rad6/rad6-dyn.test.ts packages/sim/test/rad6-dyn.test.ts
run() { rm -f $S/rad6/$1.txt; V_OUT=$S/rad6/$1.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/rad6-dyn.test.ts > $S/rad6/$1.log 2>&1; }
V_SEEDS=2101,2203,2311 V_CASES='[[5,20,-15,8],[5,-6,-30,8],[9,20,-15,8],[28,20,-15,8],[30,20,-15,8],[60,20,-15,8]]' run $2-a
V_SEEDS=2101,2203,2311 V_CASES='[[69,20,-15,8],[82,20,-15,8],[82,-6,-40,8],[105,20,-15,8],[117,20,-15,8],[118,20,-15,8]]' run $2-b
export V_TRAFFIC=low
V_SEEDS=2417,2503 V_CASES='[[8,250,190,6],[12,120,70,6],[13,700,640,6],[28,300,240,6],[50,40,90,6],[60,90,130,6],[70,500,440,6],[74,260,200,6]]' run $2-c
V_SEEDS=2417,2503 V_CASES='[[27,150,90,6],[93,60,20,6],[96,160,120,6],[29,40,80,6],[27,186,70,6],[27,195,70,6],[74,143,90,6],[29,115,60,6]]' run $2-d
V_SEEDS=2609 V_CASES='[[26,265,200,6],[17,439,380,6],[17,661,600,6],[23,151,90,6],[105,235,170,6],[15,319,260,6],[20,73,20,6],[8,397,340,6]]' run $2-e
rm -f packages/sim/test/rad6-dyn.test.ts; echo koniec > $S/rad6/$2.done
