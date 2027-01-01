#!/bin/bash
# ci.sh <lista bez .json> [--przed ref]: seria na maszynach GitHuba
cd /home/user/SpinalTap/.claude/worktrees/cien2; P=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; n=$1; shift
node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/cli.ts $P/$n.json --ci --ref HEAD "$@" --out $P/$n > $P/$n.log 2>&1
