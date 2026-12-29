cd /tmp/claude-0/s/999399459739/scratchpad/v-blask-wt
timeout 100 pnpm exec vitest run packages/engine/test/v-blask-torba.test.ts 2>&1 | grep -E "TORBA|Tests|Error"
git show b67e9d1a1:packages/engine/src/renderer/prop-views.ts > packages/engine/src/renderer/prop-views.ts
git show b67e9d1a1:packages/engine/src/renderer/koi-carp/koi-carp.ts > packages/engine/src/renderer/koi-carp/koi-carp.ts
timeout 100 pnpm exec vitest run packages/engine/test/v-blask-torba.test.ts 2>&1 | grep -E "TORBA|Tests|Error"
git checkout -q -- packages/engine/src; echo KONIEC
