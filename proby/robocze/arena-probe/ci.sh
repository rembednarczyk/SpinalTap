cd /home/user/SpinalTap/.claude/worktrees/arena
{ cat; printf '\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM\n'; } | git commit -q -F - && git log --oneline -1
