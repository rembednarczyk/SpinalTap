#!/bin/bash
# cm.sh "<tytuł>" ["<treść>"]
cd /home/user/SpinalTap/.claude/worktrees/dobycie && git add packages tools docs changelog.d && git commit -q -m "$1" ${2:+-m "$2"} -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM" && git log --oneline -1
