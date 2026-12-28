set -e
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad; O=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-e4-out; mkdir -p $O
export OMP_NUM_THREADS=1
C=tools/blender/characters/chars/mori/karta.json
cd $S/v-e4
time python3 -I tools/blender/characters/head.py --out $O/glowa.vrm --hair A
time python3 -I tools/blender/garments/garmentbuild.py --card $C --ubrania koszula,buty,spodnie,fartuch --out $O/po.vrm --baza $O/glowa.vrm --cale --plachta lancuszki-rzad
python3 -I tools/blender/garments/garmentbuild.py --card $C --ubrania koszula,buty,spodnie,fartuch --out $O/po-domyslna.vrm --baza $O/glowa.vrm --cale
cd $S/v-e4-main
python3 -I tools/blender/characters/head.py --out $O/glowa-main.vrm --hair A
python3 -I tools/blender/garments/garmentbuild.py --card $C --ubrania koszula,spodnie,fartuch --out $O/przed-main.vrm --baza $O/glowa-main.vrm --plachta lancuszki-rzad
cd $S/v-e4
python3 -I tools/blender/garments/garmentbuild.py --card $C --ubrania koszula,spodnie,fartuch --out $O/przed-nowy.vrm --baza $O/glowa.vrm --plachta lancuszki-rzad
sha256sum $O/*.vrm
