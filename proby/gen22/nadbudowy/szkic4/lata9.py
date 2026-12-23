s=open('typy2.mjs').read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]); s=s.replace(a,b)
R("if(S.L>1){for(const z of [-1,1]){const X=x+z*(e-.16);","if(S.L>1&&n>1){/* druga lampa pod zbiornikiem obok, słabsza */lampaPod(S,us[(us.length>>1)-1],v-.2,WYSIEG-1.7,LK,Math.min(1.6,e-.05),.4,0,1.5);}if(S.L>1){for(const z of [-1,1]){const X=x+z*(e-.16);")
R("ZIMNY,{k:7,g:.4,licz:0}","ZIMNY,{k:7,g:.3,licz:0}",2)
R("const R=s?.76:.6","const R=s?.86:.6")
open('typy2.mjs','w').write(s)
import json
k=json.load(open('kadry.json'));z={x['plik']:x for x in json.load(open('kn-B.json'))}['B-dachC']['poz']
for x in k:
    if x['plik'].endswith('dachC'):x['poz']=z;x['cel']=[318,17.5,-84]
json.dump(k,open('kadry.json','w'))
