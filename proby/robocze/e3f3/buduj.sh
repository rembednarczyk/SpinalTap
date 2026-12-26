set -e
cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch
python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/mori/karta.json --ubrania koszula,spodnie,fartuch --baza $1/glowa.vrm --plachta lancuszki-rzad --out $1/$2.vrm
