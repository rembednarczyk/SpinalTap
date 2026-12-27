S=/tmp/claude-0/s/999399459739/scratchpad
while kill -0 $1 2>/dev/null; do sleep 2; done
cd $S/v3-rad-head
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/zz-v3-map2.test.ts > $S/v3-rad-map2.log 2>&1; echo map2 $?
RUNS="sedan:290:1:201-208;wreck:290:1:201-204" OUT=$S/v3-rad-traf.out /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/zz-v2-traf.test.ts > $S/v3-rad-traf.log 2>&1; echo traf $?
echo '{"route":90,"s0":60,"len":340,"at":290,"kind":"sedan","dens":"high","seed":202,"secs":110,"look":"a"}' > $S/v3-rad-t1.in
TR=$S/v3-rad-t1.tr bash $S/v3-rad.sh head $S/v3-rad-t1.in $S/v3-rad-t1.out
bash $S/v3-rad.sh base $S/v3-rad-one.in $S/v3-rad-one-base.out
echo KONIEC3
