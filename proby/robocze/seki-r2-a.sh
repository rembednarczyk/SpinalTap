cd /home/user/SpinalTap/.claude/worktrees/seki-gra
export VITEST_MAX_WORKERS=2
timeout 800 pnpm exec vitest run packages/engine/test/{garment-weights,lying-lift,upper-fit,seki-trousers,garment-assets,cast-moves,rise-skin,lying-skin}.test.ts tools/code-health/test/god-measures.test.ts tools/animations/test/{ustawienie,wysokosci}.test.ts
