W=/tmp/claude-0/s/999399459739/scratchpad/pm/kabury; T=/home/user/SpinalTap/.claude/worktrees/kabury; cd $W
rm -rf shots/k2; export MIARA=1
/home/user/bin/seki-heavy timeout 900 node shoot.mjs shoot $W/dist-strona-po $T shots.json shots/k2 sekiA sekiB ludzie gang ruch auto > k2a.log 2>&1
/home/user/bin/seki-heavy timeout 900 node shoot.mjs shoot $W/dist-strona-po $T shots.json shots/k2 pm lupa lupa2 lupa3 hebi > k2b.log 2>&1
QS="?auto" /home/user/bin/seki-heavy timeout 900 node shoot.mjs shoot $W/dist-strona-po $T shots.json shots/k2 wauto > k2c.log 2>&1
echo koniec >> k2c.log
