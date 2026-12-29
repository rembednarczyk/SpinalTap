# run.sh <out-prefix> <worktree> <slices: a b rs>
R=/tmp/claude-0/s/999399459739/scratchpad/reka2; T=$2
cd $T; export VITEST_MAX_WORKERS=1
SL=${SL:-killgrab,killgrab0,heldshot,choke,liekill,fallkill,downoutkill,wake2,wake8,wake25,wake40,wake60,wake80}
RS=${RS:-front,back,head,walkdeath,downkill,twicekill,carrydead,carryslump,carryout,prone,back0,knocked,twice99,again25,out2,walk,run}
A=seki,ganger,fixer,ripperdoc,kaito,kurosawa,mori,ume,hana,genzo,ren,fumiko,kenta
B=goro,oyaji,sachiko,tetsu,hideo,mei,sabu,hina,takumi,shiro,tomo,nobu,koji
C=daigo,riko,kiku,akane,barman,koi-regular-1,koi-regular-2,salaryman,gull-guard,mika,setsuko,nao,archivist
for x in $3; do
  case $x in a) W=$SL K=$A D=3;; b) W=$SL K=$B D=3;; c) W=$SL K=$C D=3;; rs) W=$RS K=${RC:-goro,sabu,seki,kurosawa,archivist,ume,mei,genzo,mori,hana} D=0;; al) W=${AL:-prone,back0,twice75,twice90,twice105,twice120,again25,again35,carryout} K=$A,$B,$C D=0;; esac
  F=packages/engine/test/reka2-probe-$1-$x.test.ts; cp $R/P.ts $F; rm -f $R/$1-$x.json.prog
  PROBE_WAYS=$W PROBE_CAST=$K PROBE_DEEP=$D PROBE_OUT=$R/$1-$x.json /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run $F 2>&1 | tail -12
  rm $F
done
echo KONIEC
