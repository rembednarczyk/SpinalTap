W=/tmp/claude-0/s/999399459739/scratchpad/pm/kabury; T=/home/user/SpinalTap/.claude/worktrees/kabury; export VITEST_MAX_WORKERS=2
cd $T; /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/{loadout,carry-activity,crowd-carry,garment-assets,garment-opening,garment-weights,menu-and-garment-retry}.test.ts > $W/testy3.log 2>&1; echo "kod $?" >> $W/testy3.log
/home/user/bin/seki-heavy timeout 900 pnpm build > $W/build3.log 2>&1; echo "kod $?" >> $W/build3.log
rm -rf $W/dist-po.nowy; cp -r packages/app/dist $W/dist-po.nowy && rm -rf $W/dist-po && mv $W/dist-po.nowy $W/dist-po && git rev-parse HEAD > $W/dist-po.sha && cp $W/dist-po.sha $W/dist-po/SHA
cd $W; /home/user/bin/seki-heavy timeout 600 node gra3.mjs $W/dist-po shots/g-po > gra3.log 2>&1; echo koniec >> gra3.log
