cd /home/user/SpinalTap/.claude/worktrees/mori-atlas
R=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k
python3 -I tools/blender/characters/head.py --out $R/glowa.vrm | tail -2 && python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/mori/karta.json --ubrania koszula,buty,spodnie,fartuch --out $R/$1.vrm --baza $R/glowa.vrm --cale --plachta lancuszki-rzad 2>&1 | tail -8; ls -l $R/$1.vrm; python3 -c "
import json;d=json.load(open('$R/$1.json'));print(d['atlas'],d['trojkaty'])"
