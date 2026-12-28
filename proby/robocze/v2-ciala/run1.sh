export VITEST_MAX_WORKERS=1 VDIR=/tmp/claude-0/s/999399459739/scratchpad/v2-ciala
cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-wt; VTAG=PO timeout 500 pnpm exec vitest run packages/engine/test/v2-dump.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/dump-po.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-baza; VTAG=BAZA timeout 500 pnpm exec vitest run packages/engine/test/v2-dump.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/dump-baza.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-ciala-wt; VOUT=/tmp/claude-0/s/999399459739/scratchpad/v2-ciala/a-po.txt VTAG=PO VC=mori,kaito,hana,ume,kurosawa,mei timeout 900 pnpm exec vitest run packages/engine/test/v2-a.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-ciala/a-po.log 2>&1
