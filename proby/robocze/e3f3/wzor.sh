# wzor.sh <kto> <klipy>
set -e
cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments; mkdir -p /tmp/claude-0/s/999399459739/scratchpad/e3f3/wzor/$1
exec python3 -I ruch.py wzor --card ../characters/chars/mori/karta.json --baza /tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/glowa.vrm --pozy /tmp/claude-0/s/999399459739/scratchpad/e3f3/pozy/przed/$1/lancuszki-rzad.json --klip "$2" --out /tmp/claude-0/s/999399459739/scratchpad/e3f3/wzor/$1
