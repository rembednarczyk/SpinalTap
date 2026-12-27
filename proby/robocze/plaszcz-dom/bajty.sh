O=/tmp/claude-0/s/999399459739/scratchpad/plaszcz-dom; T=/home/user/SpinalTap/.claude/worktrees/plaszcz
mkdir -p $O/b
for t in "$O/main main" "$T po"; do set -- $t
python3 -I $1/tools/blender/characters/head.py --card $1/tools/blender/characters/chars/mori/karta.json --out $O/b/glowa-$2.vrm >/dev/null 2>&1
for n in seki kaito nobu oyaji tetsu sachiko tlum-tega tlum-wysoka ume; do [ -f $1/tools/blender/characters/chars/$n/karta.json ] && python3 -I $1/tools/blender/garments/garmentbuild.py --card $1/tools/blender/characters/chars/$n/karta.json --ubrania koszula,spodnie --out $O/b/$n-$2.vrm >/dev/null 2>&1; done
python3 -I $1/tools/blender/garments/garmentbuild.py --card $1/tools/blender/characters/chars/mori/karta.json --ubrania koszula,spodnie,fartuch --baza $O/b/glowa-$2.vrm --out $O/b/mori-$2.vrm >/dev/null 2>&1
done
python3 -I $T/tools/blender/garments/garmentbuild.py --card $T/tools/blender/characters/chars/ume/karta.json --ubrania koszula,spodnie,plaszcz --out $O/ume.vrm | tail -1
for a in $O/b/*-main.vrm; do b=${a%-main.vrm}-po.vrm; cmp -s $a $b && echo "ROWNE $(basename $a)" || echo "ROZNE $(basename $a)"; done
sha256sum $O/*.vrm
echo KONIEC
