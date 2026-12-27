# p2.sh <lista> <nr> [dodatkowe argumenty podglądu]
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/mokro; l=$1; n=$2; shift 2
/home/user/bin/seki-heavy timeout 900 node /home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/podglad.ts $S/pm/mokro/$l.json --out $S/pm/mokro/pod/$n "$@" 2>&1 | tail -6
cd $S/pm/mokro; python3 pokaz.py v.png 1000 2 $(python3 -c "import json;print(' '.join('pod/$n/'+k+'.png' for k in json.load(open('$l.json'))['zdjecia'][0]['kadry']))")
