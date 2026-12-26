cd /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r3
while [ ! -f out/koniec ]; do sleep 4; done
cd po; VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 3500 npx vitest run packages/engine > ../razem.log 2>&1; echo "kod $?" >> ../razem.log
