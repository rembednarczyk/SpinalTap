R=/tmp/claude-0/s/999399459739/scratchpad/reka; cd $R/film-wt
F=packages/engine/src/renderer/clips/hands-over-ground.ts; cp $F $R/hog.ts
run(){ TMP_OUT=$R/m-$1.json timeout 600 pnpm exec vitest run packages/engine/test/reka-tmp.test.ts 2>&1 | tail -4; cp $R/hog.ts $F; }
run base
sed -i 's/const sign = side === 0 ? -1 : 1;/const sign = -1;/' $F; run signL
sed -i 's/const sign = side === 0 ? -1 : 1;/const sign = 1;/' $F; run signR
sed -i 's/v.out \* sign/0/' $F; run out0
sed -i 's/handSpots(rig, side,/handSpots(rig, 0,/' $F; run side0
sed -i 's/?? (on ? 1 : 0)/?? 0/' $F; run was0
echo KONIEC
