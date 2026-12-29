cd /home/user/SpinalTap/.claude/worktrees/mori-atlas
R=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2
python3 -I tools/blender/characters/head.py --out $R/glowa.vrm | tail -2 && python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/mori/karta.json --ubrania koszula,buty,spodnie,fartuch --out $R/mori3.vrm --baza $R/glowa.vrm --cale --plachta lancuszki-rzad 2>&1 | tail -8; ls -l $R/mori3.vrm; grep -A3 '"atlas"\|razem' $R/mori3.json | grep -v element
