cd /tmp/claude-0/s/999399459739/scratchpad/pm/kabury
/home/user/bin/seki-heavy timeout 600 node shoot.mjs build /home/user/SpinalTap/.claude/worktrees/kabury /tmp/claude-0/s/999399459739/scratchpad/pm/kabury/dist-strona-r2 > r2b.log 2>&1 || exit 1
/home/user/bin/seki-heavy timeout 900 node shoot.mjs shoot /tmp/claude-0/s/999399459739/scratchpad/pm/kabury/dist-strona-r2 /home/user/SpinalTap/.claude/worktrees/kabury shots-r2.json shots/r2-po > r2s.log 2>&1
/home/user/bin/seki-heavy timeout 900 node shoot.mjs shoot /tmp/claude-0/s/999399459739/scratchpad/pm/kabury/dist-strona-po /home/user/SpinalTap/.claude/worktrees/kabury shots-r2.json shots/r2-przed kurtkaA kurtkaB gang hebi2 pm > r2p.log 2>&1
echo koniec >> r2p.log
