cd /home/user/SpinalTap/.claude/worktrees/mori-atlas
python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/mori/karta.json --ubrania koszula,buty,spodnie,fartuch --out $1 --baza /tmp/claude-0/s/999399459739/scratchpad/0132-e6/glowa.vrm --cale --plachta lancuszki-rzad 2>&1 | tail -12
