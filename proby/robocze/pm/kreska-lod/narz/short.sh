short () 
{ 
    python3 -I -c "
import sys,json,re
for l in sys.stdin:
    m=re.match(r'(\w+) (\{\"A\".*)',l)
    if m:
        try: d=json.loads(m[2])
        except Exception: print(l[:200]); continue
        print(m[1],'A',d['A']['ms'],'B',d['B']['ms'],'BdoA',d['BdoA']['inne'],d['BdoA']['ponad1'],d['BdoA']['najw'])
    elif 'razem' in l: print(l[:5],re.search(r'razem\":\"([^\"]*)',l)[1])
    else: print(l[:200].rstrip())"
}
