# p.sh <nr> [dodatkowe argumenty podglądu]
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/mokro; n=$1; shift
/home/user/bin/seki-heavy timeout 600 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts $S/pm/mokro/l6low.json --out $S/pm/mokro/pod/$n "$@" 2>&1 | tail -6
cd $S; python3 pm/mokro/pokaz.py pm/mokro/v.png 900 2 pm/mokro/pod/$n/{zdobienia,mega,prog,klin,koi,zach}.png
