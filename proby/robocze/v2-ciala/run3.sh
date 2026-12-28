export VITEST_MAX_WORKERS=1
for v in wt:PO baza:BAZA; do d=${v%%:*}; t=${v##*:}; cp /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/v2-n.test.ts /tmp/claude-0/s/999399459739/scratchpad/v-ciala-$d/packages/engine/test/; cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-$d
VOUT=/tmp/claude-0/s/999399459739/scratchpad/v2-ciala/n-$t.txt VTAG=$t timeout 500 pnpm exec vitest run packages/engine/test/v2-n.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/n-$t.log 2>&1 &
done; wait
cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-baza; VOUT=/tmp/claude-0/s/999399459739/scratchpad/v2-ciala/a-baza.txt VTAG=BAZA VC=mori timeout 500 pnpm exec vitest run packages/engine/test/v2-a.test.ts -t "60" > /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/a-baza.log 2>&1
