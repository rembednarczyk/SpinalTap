#!/bin/bash
# c.sh "<treść>" : commit tego, co w indeksie, ze stopką
cd /home/user/SpinalTap/.claude/worktrees/farba
printf '%s\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM\n' "$1" > /tmp/claude-0/s/999399459739/scratchpad/p1d-r3/msg; git commit -q -F /tmp/claude-0/s/999399459739/scratchpad/p1d-r3/msg && git log --oneline -1 | cat
