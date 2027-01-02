# usage: shot.sh name [vrm]   (vrm put in the game's place for the run)
cd /home/user/SpinalTap/.claude/worktrees/ubranie-do-ciala; T=/tmp/claude-0/s/999399459739/scratchpad/stroj2; M=packages/app/public/models/seki.vrm
[ -n "$2" ] && cp $M $T/keep.vrm && cp $2 $M
/home/user/bin/seki-heavy timeout 400 node tools/character-preview/src/podglad.ts seki --out $T/$1 --arkusze kolnierz --bez-raportu
[ -n "$2" ] && cp $T/keep.vrm $M
git status --short | grep vrm; true
