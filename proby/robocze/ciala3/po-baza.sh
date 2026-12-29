#!/bin/bash
while kill -0 13930 2>/dev/null; do sleep 2; done
cd /tmp/claude-0/s/999399459739/scratchpad/ciala3; ./run.sh /home/user/SpinalTap/.claude/worktrees/ciala $PWD/po60.jsonl
