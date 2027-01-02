S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-e14b
for i in 2 4 5 7 8 9; do
python3 -I - $i <<'E'
import json,sys
m=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/v-e14b-mut.json'))['mutacje'][int(sys.argv[1])]
s=open(m['plik']).read(); assert s.count(m['tekst'])==1; open(m['plik'],'w').write(s.replace(m['tekst'],m['zamiana'])); print('#',int(sys.argv[1])+1,m['nazwa'])
E
timeout 120 python3 -I tools/blender/characters/test/test_wardrobe.py 2>&1 | grep -E "^(FAIL|ERROR|Ran|OK)"
git checkout -q -- tools/blender/characters/seki
done
