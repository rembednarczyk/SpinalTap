# miara.sh <pozy> <kto> <klipy> <co-ile> pliki
cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments
p=$1; k=$2; c="$3"; i=$4; shift 4
python3 -I ruch.py miara --card ../characters/chars/mori/karta.json --baza /tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/glowa.vrm --wzor /tmp/claude-0/s/999399459739/scratchpad/e3f3/wzor/$k --pozy-w /tmp/claude-0/s/999399459739/scratchpad/e3f3/pozy/$p/$k --klip "$c" --co-ile $i "$@"
