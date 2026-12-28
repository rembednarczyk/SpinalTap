S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-e3d-out; cd $S/v-e3d
for c in oyaji sachiko tlum-tega ume; do python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/$c/karta.json --ubrania koszula,spodnie,buty --out $O/ciala/$c-przed.vrm >/dev/null; done
for f in przesuniecia skora-wagi; do sed "s#^O=.*#O='$O'#" $S/0132-e3d/$f.py > $O/$f.py; echo "== $f"; python3 $O/$f.py $S/v-e3d; done
