cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch; export VITEST_MAX_WORKERS=2
pnpm mutate docs/mutacje/adr0132-e3f-w-grze.json --out /tmp/claude-0/s/999399459739/scratchpad/e3f3/mut-g > /tmp/claude-0/s/999399459739/scratchpad/e3f3/mut-g.log 2>&1
pnpm dowod packages/engine/test/sheet-hang.test.ts --files packages/engine/src/renderer/sheet-net.ts,packages/engine/src/renderer/sheet-legs.ts,packages/engine/src/renderer/sheet-skin.ts,packages/engine/src/renderer/sheet-chains.ts,packages/engine/src/renderer/sheet-file.ts --base origin/main > /tmp/claude-0/s/999399459739/scratchpad/e3f3/dowod.log 2>&1
pnpm mutate --auto-progi --base origin/main > /tmp/claude-0/s/999399459739/scratchpad/e3f3/progi.log 2>&1
