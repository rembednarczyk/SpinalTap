R=/tmp/claude-0/s/999399459739/scratchpad/reka; cd $R/film-wt
F=packages/engine/src/renderer/clips/hands-over-ground.ts
export PROBE_WAYS=twice,late,late2
r(){ PROBE_OUT=$R/w-$1.json timeout 900 pnpm exec vitest run packages/engine/test/reka-probe.test.ts 2>&1 | tail -4; }
PROBE_OFF=1 r off
r jeden
sed -i 's/?? (on ? 1 : 0)/?? 0/' $F; r zero; cp $R/hog.ts $F
echo KONIEC
