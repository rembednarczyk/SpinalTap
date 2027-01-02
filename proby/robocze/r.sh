M=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad
cd /home/user/SpinalTap/.claude/worktrees/kucanie
export VITEST_MAX_WORKERS=2
V_OUT=$M/$1.json timeout 900 pnpm exec vitest run --root . packages/engine/test/r2-unosi.test.ts 2>&1 | grep -E "Tests|Error|rror:"; python3 -I $M/un.py $M/$1.json x
