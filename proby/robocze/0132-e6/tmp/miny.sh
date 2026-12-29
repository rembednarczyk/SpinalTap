cd /home/user/SpinalTap/.claude/worktrees/mori-atlas
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm podglad:postac $1 --out $2 --arkusze $3 > $2.log 2>&1; echo kod $? >> $2.log
