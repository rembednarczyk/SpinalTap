S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-e6-out
T=$1; D=$2
G=$S/$T/tools/blender/garments; C=$S/$T/tools/blender/characters
export OMP_NUM_THREADS=2
for n in oyaji sachiko tlum-tega kaito nobu tetsu tlum-wysoka ume; do
 python3 -I $G/garmentbuild.py --card $C/chars/$n/karta.json --ubrania koszula,spodnie --out $O/$D/$n.vrm >$O/$D/$n.json 2>&1 || echo FAIL $D $n
done
for n in kaito sachiko; do python3 -I $G/garmentbuild.py --card $C/chars/$n/karta.json --ubrania koszula,spodnie,fartuch --out $O/$D/$n-f.vrm >$O/$D/$n-f.json 2>&1 || echo FAIL $D $n-f; done
python3 -I $G/garmentbuild.py --card $C/chars/sachiko/karta.json --ubrania koszula,spodnie --tkanki --out $O/$D/sachiko-t.vrm >$O/$D/sachiko-t.json 2>&1 || echo FAIL $D sachiko-t
python3 -I $C/head.py --card $C/chars/mori/karta.json --hair A --out $O/$D/glowa.vrm >$O/$D/glowa.json 2>&1 || echo FAIL glowa
python3 -I $G/garmentbuild.py --card $C/chars/mori/karta.json --ubrania koszula,buty,spodnie,fartuch --cale --baza $O/$D/glowa.vrm --out $O/$D/mori.vrm >$O/$D/mori.json 2>&1 || echo FAIL mori
echo KONIEC $D
