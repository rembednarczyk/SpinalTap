# run.sh <out-prefix> [worktree]
R=/tmp/claude-0/s/999399459739/scratchpad/reka2; T=${2:-/home/user/SpinalTap/.claude/worktrees/reka2}
cd $T; export VITEST_MAX_WORKERS=1
cp $R/P.ts packages/engine/test/reka2-probe-$1.test.ts
SL=killgrab,killgrab0,heldshot,choke,liekill,fallkill,downoutkill,wake2,wake8,wake25,wake40,wake60,wake80
RS=front,back,head,walkdeath,downkill,twicekill,carrydead,carryslump,carryout,prone,back0,knocked,twice99,again25,out2,walk,run
PROBE_WAYS=$SL PROBE_OUT=$R/$1-sl.json /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/reka2-probe-$1.test.ts 2>&1 | tail -12
PROBE_WAYS=$RS PROBE_DEEP=0 PROBE_CAST=${RC:-goro,sabu,seki,kurosawa,archivist,ume,mei,genzo,mori,hana} PROBE_OUT=$R/$1-rs.json /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/reka2-probe-$1.test.ts 2>&1 | tail -12
rm $T/packages/engine/test/reka2-probe-$1.test.ts
echo KONIEC
