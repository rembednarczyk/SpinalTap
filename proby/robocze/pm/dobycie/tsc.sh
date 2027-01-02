#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/dobycie; /home/user/bin/seki-heavy timeout 600 pnpm exec tsc --noEmit -p packages/engine; echo rc=$?
