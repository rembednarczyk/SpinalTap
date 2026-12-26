#!/bin/bash
# run.sh <prefix> : each chunk its own entry to the queue (mutate takes the lock itself)
cd /home/user/SpinalTap/.claude/worktrees/rece
export VITEST_MAX_WORKERS=2
D=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/rece2-mut
for f in $(ls $D/$1[0-9]*.json | sort -V); do b=$(basename $f .json); pnpm mutate $f --no-baseline --out $D/out-$b > $D/$b.log 2>&1; echo "$b rc=$?" >> $D/$1.done; done
echo KONIEC >> $D/$1.done
