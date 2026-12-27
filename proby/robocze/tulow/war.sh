# war.sh <nazwa> <palce> <swing> <beside> <kto> <ujecia>
S=/tmp/claude-0/s/999399459739/scratchpad/tulow; cd /home/user/SpinalTap/.claude/worktrees/tulow/packages/engine/src
sed -i "s/fingers: [0-9.]*,/fingers: $2,/" renderer/upper-fit.ts; sed -i "s/^const SLOPE = .*;/const SLOPE = $3;/; s/^const BESIDE = .*;/const BESIDE = $4;/" npr/cloth-dent.ts
rm -rf $S/war/$1/ugin/$5; bash $S/seria.sh $6 war/$1 ugin $5 | tail -1
