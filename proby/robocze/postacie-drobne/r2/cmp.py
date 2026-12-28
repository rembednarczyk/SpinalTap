import json,numpy as np,sys
S='/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/r2/'
a=json.load(open(S+'b-main.json'));b=json.load(open(S+sys.argv[1]))
assert a.keys()==b.keys();w=0;n=0;r=0
for k in a:
    x,y=np.array(a[k]).reshape(-1,16),np.array(b[k]).reshape(-1,16);n+=len(x)
    d=np.abs(x-y);w=max(w,d[:,12:15].max());r=max(r,d[:,:12].max())
print('kosci',len(a),'probek',n,'najwieksza roznica polozenia mm',w*1000,'obrotu',r)
