O=/tmp/claude-0/s/999399459739/scratchpad/v-plaszcz-out; T=/tmp/claude-0/s/999399459739/scratchpad/v-plaszcz/tools/blender
for n in kurosawa ume; do timeout 200 python3 -I $T/garments/garmentbuild.py --card $T/characters/chars/$n/karta.json --ubrania koszula,spodnie,plaszcz --out $O/$n.vrm | tail -2; done
timeout 100 python3 -I $T/characters/head.py --card $T/characters/chars/mori/karta.json --out $O/glowa.vrm >/dev/null
timeout 200 python3 -I $T/garments/garmentbuild.py --card $T/characters/chars/mori/karta.json --ubrania koszula,spodnie,fartuch --baza $O/glowa.vrm --out $O/mori.vrm | tail -2
sha256sum $O/*.vrm /tmp/claude-0/s/999399459739/scratchpad/plaszcz-dom/b/mori-main.vrm
cd $T/garments && timeout 300 python3 -m unittest test.test_coat 2>&1 | tail -5
echo KONIEC
