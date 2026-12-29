cd /tmp/claude-0/s/999399459739/scratchpad/v-koi3
T="timeout 300 pnpm exec vitest run packages/engine/test/v-koi3-tri.test.ts"
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-koi3-cz-po.txt $T
F=$(git diff --name-only --diff-filter=M c41e27ac4..HEAD -- packages/engine/src packages/sim/src)
git checkout -q c41e27ac4 -- $F
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-koi3-cz-przed.txt $T
git checkout -q HEAD -- $F
