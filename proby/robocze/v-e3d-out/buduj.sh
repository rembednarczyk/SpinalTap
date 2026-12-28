S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-e3d
for c in kaito nobu oyaji sachiko tetsu tlum-tega tlum-wysoka ume; do
python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/$c/karta.json --ubrania koszula,spodnie,buty --tkanki --out $S/v-e3d-out/ciala/$c-po.vrm >/dev/null || echo "BLAD $c"
cmp $S/v-e3d-out/ciala/$c-po.vrm $S/0132-e3d/ciala/$c-po.vrm && echo "$c te same"; done; echo KONIEC
