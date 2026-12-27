cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
W=$1; w=$2; c=$3; h=$4; shift 4
for k in "$@"; do /home/user/bin/seki-heavy timeout 850 python3 -I tools/blender/garments/coatsim.py --card tools/blender/characters/chars/$c/karta.json --pozy $O/${w}23.poz.json --klip $k --siedzisko $h --out $O/$W-$w; done; echo KONIEC
