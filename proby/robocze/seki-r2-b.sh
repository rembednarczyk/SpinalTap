cd /home/user/SpinalTap/.claude/worktrees/seki-gra
export VITEST_MAX_WORKERS=2
FILES=$(grep -rlE "arm-scene\"|upper-fit\"|lying-lift\"|character-models\"|upper-rig\"|own-arms\"|garment-fit\"" packages/engine/test tools/animations/test --include=*.test.ts | sort -u)
timeout 880 pnpm exec vitest run $FILES packages/engine/test/garment-weights.test.ts packages/engine/test/garment-assets.test.ts packages/engine/test/cast-moves.test.ts packages/engine/test/rise-skin.test.ts packages/engine/test/arm-room.test.ts tools/code-health/test tools/animations/test/ustawienie.test.ts tools/animations/test/wysokosci.test.ts
