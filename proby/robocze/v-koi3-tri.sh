cd /tmp/claude-0/s/999399459739/scratchpad/v-koi3
T="timeout 300 pnpm exec vitest run packages/engine/test/v-koi3-tri.test.ts"
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-koi3-tri-po.txt $T
timeout 300 pnpm exec vitest run packages/engine/test/facade2077.test.ts -t "keeps a building to"
F=$(git diff --name-only --diff-filter=M c41e27ac4..HEAD -- packages/engine/src packages/sim/src)
git checkout -q c41e27ac4 -- $F
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-koi3-tri-przed.txt $T
timeout 300 pnpm exec vitest run packages/engine/test/facade2077.test.ts -t "keeps a building to"
git checkout -q HEAD -- $F
git status --short
