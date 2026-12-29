#!/bin/bash
# poscig-sync.sh: kod sim z gałęzi do kopii pomiarowej
W=/tmp/claude-0/s/999399459739/scratchpad/poscig-wt/packages/sim
[ -d "$W/src" ] && find "$W/src" -mindepth 1 -delete && cp -a /home/user/SpinalTap/.claude/worktrees/poscig/packages/sim/src/. "$W/src/" && diff -rq /home/user/SpinalTap/.claude/worktrees/poscig/packages/sim/src "$W/src" && echo zgodne
