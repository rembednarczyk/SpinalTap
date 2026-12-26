#!/bin/bash
# ci.sh <plik z treścią> : commit wszystkich zmian śledzonych i podanych nowych plików
cd /home/user/SpinalTap/.claude/worktrees/farba
{ cat "$1"; printf '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM\n'; } > /tmp/claude-0/s/999399459739/scratchpad/p1d-r2/msg.full
git add packages changelog.d docs && git commit -q -F /tmp/claude-0/s/999399459739/scratchpad/p1d-r2/msg.full && git log --oneline -1
