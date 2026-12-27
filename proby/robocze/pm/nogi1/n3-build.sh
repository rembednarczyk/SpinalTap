P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; cd /home/user/SpinalTap/.claude/worktrees/nogi
timeout 700 pnpm build > $P/build-po3.log 2>&1; echo po $?
rm -rf $P/dist-po; cp -r packages/app/dist $P/dist-po; git rev-parse HEAD > $P/dist-po/sha.txt; git rev-parse HEAD > $P/dist-po.sha
bash $P/n3-mierz.sh po3 palka-seki,palka-bieg,cios-bieg,cios,stop,oslona-cios2,sprint,sprint-stop
# baza: ten sam pomiar na źródłach renderera z ca94e2a44, potem powrót
git checkout ca94e2a44 -- packages/engine/src; bash $P/n3-mierz.sh przed3 oslona-cios2,palka-seki,palka-bieg,stop
git checkout HEAD -- packages/engine/src; git status --short; echo koniec
