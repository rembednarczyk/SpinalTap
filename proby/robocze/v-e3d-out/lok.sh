S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-e3d
t() { python3 -I tools/blender/characters/test/test_tkanki.py 2>&1 | grep -E "^(FAIL|ERROR|OK|FAILED|AssertionError|KeyError)" | paste -sd' '; }
m() { python3 - "$2" "$3" "$4" <<'P'
import sys
f,a,b=sys.argv[1:]; s=open(f).read(); assert s.count(a)==1,(f,s.count(a)); open(f,'w').write(s.replace(a,b))
P
echo "$1: $(t)"; git checkout -q -- "$2"; }
echo "baza: $(t)"
G=tools/blender/garments/garmentbuild.py; K=tools/blender/characters/tkanki.py; A=tools/blender/characters/tkanka.py
m "L1 --tkanki nie dochodzi do budowy" $G "a.cale, a.tkanki)" "a.cale, False)"
m "L2 tkanki zawsze" $G "    if tissue:" "    if True:"
m "L3 zasięg wag pośladków x2" $A "'zasieg': (1.5, 1.5, 1.5)" "'zasieg': (3, 3, 3)"
m "L4 oś 5 cm głębiej x3" $K "(t['grubosc'] + .05)" "(t['grubosc'] + .15)"
m "L5 sprężyny szablonu zostają" $K "if gone and 'boneGroups' in springs:" "if False:"
git status --short
