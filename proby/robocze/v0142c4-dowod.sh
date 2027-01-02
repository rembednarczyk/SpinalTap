cd /tmp/claude-0/s/999399459739/scratchpad/v0142c4
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
O=/tmp/claude-0/s/999399459739/scratchpad/v0142c4-out; mkdir -p $O
B=$(git merge-base origin/main HEAD)
grep -ln "PreviewStage" packages/engine/test/*.ts
timeout 900 pnpm dowod packages/engine/test/sheet-links.test.ts packages/engine/test/sheet-wiring.test.ts packages/engine/test/sheet-colour-pixel.test.ts --files $(git diff --name-only $B..HEAD -- packages/engine/src packages/app/src) --base $B --out $O/d1
timeout 900 pnpm dowod packages/engine/test/sheet-outline.test.ts packages/engine/test/start-pace-wiring.test.ts packages/engine/test/model-loader.test.ts --files packages/engine/src/npr/outline.ts packages/engine/src/npr/toon-material.ts packages/engine/src/renderer/babylon-renderer.ts packages/engine/src/renderer/character-views.ts --base $B --out $O/d2
