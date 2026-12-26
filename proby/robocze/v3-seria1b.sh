while kill -0 19460 2>/dev/null; do sleep 5; done
H=/home/user/bin/seki-heavy
for w in po main; do $H bash /tmp/claude-0/s/999399459739/scratchpad/v3-run.sh v3-$w v-rece-nogi v3-nogi-$w.txt seki,hana ume,kurosawa V_X=1; done
for k in 1 2 3; do for w in main po; do for co in chod stanie; do (cd /tmp/claude-0/s/999399459739/scratchpad/v3-$w && V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v3-koszt.txt V_NAZWA=$w V_CO=$co $H timeout 600 npx vitest run packages/engine/test/v-rece-koszt.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v3-koszt.log 2>&1); done; done; done
echo koniec
