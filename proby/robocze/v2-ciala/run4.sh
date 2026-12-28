export VITEST_MAX_WORKERS=1 VDIR=/tmp/claude-0/s/999399459739/scratchpad/v2-ciala
for v in wt:PO baza:BAZA; do d=${v%%:*}; t=${v##*:}; cp /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/v2-m.test.ts /tmp/claude-0/s/999399459739/scratchpad/v-ciala-$d/packages/engine/test/; cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-$d
VOUT=/tmp/claude-0/s/999399459739/scratchpad/v2-ciala/m-$t.txt VTAG=$t timeout 700 pnpm exec vitest run packages/engine/test/v2-m.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/m-$t.log 2>&1 &
done; wait
