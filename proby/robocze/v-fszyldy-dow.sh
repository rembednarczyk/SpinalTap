cd /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy
while kill -0 $(cat /tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-d.pid) 2>/dev/null; do sleep 3; done
export VITEST_MAX_WORKERS=2
T=packages/engine/test; M=packages/engine/src/renderer
d() { n=$1; shift; echo "== $n"; /home/user/bin/seki-heavy timeout 280 pnpm dowod "$@" --base origin/main 2>&1 | tail -12; }
d plotek $T/street-trifles.test.ts --files $M/mapcity/prop-civic.ts
d butla-torba $T/street-trifles.test.ts --files $M/mapcity/room-detail-models.ts packages/app/public/city/room-detail-deptak-props.glb
d tablica $T/plate-room.test.ts --files $M/mapcity/venue-plan.ts
d koi $T/koi-sign.test.ts --files $M/koi-sign.ts $M/koi-sign-plan.ts
d szyldy-kurtyny $T/street-blades.test.ts $T/rod-sheets.test.ts --files $M/mapcity/canyon-signs.ts $M/mapcity/cell-builder.ts
echo KONIEC
