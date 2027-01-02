#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/dobycie; VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 500 pnpm exec vitest run packages/engine/test/{garment-assets,garment-opening,garment-weights,menu-and-garment-retry}.test.ts
