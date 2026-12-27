S=/tmp/claude-0/s/999399459739/scratchpad
while kill -0 $1 2>/dev/null; do sleep 2; done
cd $S/v3-rad-head; rm -f $S/v3-rad-dbg.out
ONE='{"route":106,"s0":120,"len":300,"at":280,"kind":"park","dens":"low","seed":201,"secs":90,"leaves":60}' OUT=$S/v3-rad-dbg.out /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/sim/test/zz-v3-dbg.test.ts packages/sim/test/zz-v3-map.test.ts > $S/v3-rad-map.log 2>&1; echo map $?
bash $S/v3-rad.sh head $S/v3-rad-park.in $S/v3-rad-park-head.out
bash $S/v3-rad.sh base $S/v3-rad-park.in $S/v3-rad-park-base.out
bash $S/v3-rad.sh head $S/v3-rad-left2.in $S/v3-rad-left2-head.out
echo KONIEC2
