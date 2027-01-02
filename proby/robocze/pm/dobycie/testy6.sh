#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/dobycie; VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/cast-moves.test.ts
