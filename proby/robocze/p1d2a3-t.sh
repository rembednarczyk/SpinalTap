cd /home/user/SpinalTap/.claude/worktrees/swiatlo; (cd packages/engine && timeout 300 pnpm exec tsc --noEmit -p . | head)
VITEST_MAX_WORKERS=2 timeout 300 pnpm exec vitest run packages/engine/test/{neon-field,dusk-look,dusk-pixel,sky-cloud,city-look-wiring,paint-pass,lantern-light}.test.ts 2>&1 | grep -v "^$" | tail -${1:-30}
