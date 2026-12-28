cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-e4
for n in po przed; do f=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-e4/packages/engine/test/whole-figure.glb; [ $n = przed ] && f=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-e4-przed.glb
V_FILE=$f V_NAME=$n V_OUT=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-e4-sonda2-$n.txt V_WHAT=pelne timeout 420 pnpm exec vitest run packages/engine/test/v-e4-sonda.test.ts --testTimeout=900000 2>&1 | grep -v BJS | tail -6 & done; wait
