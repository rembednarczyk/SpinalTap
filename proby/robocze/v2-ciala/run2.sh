export VITEST_MAX_WORKERS=1 VDIR=/tmp/claude-0/s/999399459739/scratchpad/v2-ciala
for v in wt:PO baza:BAZA; do d=${v%%:*}; t=${v##*:}; cp /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/v2-[bc].test.ts /tmp/claude-0/s/999399459739/scratchpad/v-ciala-$d/packages/engine/test/; cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-$d
VTAG=$t timeout 300 pnpm exec vitest run packages/engine/test/v2-c.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/c-$t.log 2>&1
VOUT=/tmp/claude-0/s/999399459739/scratchpad/v2-ciala/b-$t.txt VTAG=$t timeout 500 pnpm exec vitest run packages/engine/test/v2-b.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/b-$t.log 2>&1
done
