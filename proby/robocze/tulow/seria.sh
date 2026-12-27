# seria.sh <ujecia> <katalog> <warianty> <kto...>
cd /home/user/SpinalTap/.claude/worktrees/tulow; S=/tmp/claude-0/s/999399459739/scratchpad/tulow; u=$1; t=$2; w=$3; shift 3
for k in "$@"; do for v in ${w//,/ }; do /home/user/bin/seki-heavy timeout 900 node $S/film.ts $v $k $u $t; done; done; echo KONIEC
