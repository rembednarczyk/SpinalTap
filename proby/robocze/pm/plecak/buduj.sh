P=/tmp/claude-0/s/999399459739/scratchpad/pm/plecak; cd /home/user/SpinalTap/.claude/worktrees/plecak
if [ "$1" = przed ]; then git switch -q --detach origin/main; fi
/home/user/bin/seki-heavy timeout 900 pnpm build > $P/dist-$1.log 2>&1; k=$?
git rev-parse HEAD > $P/dist-$1.sha
[ $k = 0 ] && { rm -rf $P/dist-$1; cp -r packages/app/dist $P/dist-$1; }
if [ "$1" = przed ]; then git switch -q feat/plecak-z-generatora; fi
echo "koniec $1 kod $k"
