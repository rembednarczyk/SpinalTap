import json,sys,collections
V='/tmp/claude-0/s/999399459739/scratchpad/v-obch-out/'
def rd(p):
  r=json.load(open(p)); return r.get('result',r)
n=sys.argv[1]; O='/tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/'
def L(p):
  a=collections.OrderedDict()
  for x in map(json.loads,rd(p)['rows']):
    k=(x['wide'],x['N']); v=a.setdefault(k,[0,0,0]); v[0]+=1; v[1]+=x['blow']>=0; v[2]+=sum(int(f.split()[7]) for f in x['foes'])
  return a
M,H,N=L(V+'szpara2-v-obch-b/v-obch-a.json'),L(V+'szpara2-v-obch/v-obch-a.json'),L(O+n+'-a/v-obch-a.json')
print('wide,N  n | main | runda1 | teraz (ciosy, zawrotki)')
for k in sorted(M): print(k,M[k][0],M[k][1:],H[k][1:],N[k][1:])
print('suma',*[[sum(v[i] for v in d.values()) for i in (1,2)] for d in (M,H,N)])
r=rd(O+n+'-a/v-obch-a.json'); print('ms',r['ms'],'max',max(json.loads(x)['max'] for x in r['rows']))
def C(p):
  a={}
  for l in rd(p)['out']:
    h,t=l.split(': '); k=h.split(' skos')[0]; v=a.setdefault(k,[0,0,0])
    for q in t.split('  '): b,_,z=q.split('/'); v[0]+=1; v[1]+=float(b)>=0; v[2]+=int(z)
  return a
M,H,N=C(V+'skos-v-obch-b/v-obch-c.json'),C(V+'skos-v-obch/v-obch-c.json'),C(O+n+'-c/v-obch-c.json')
for k in M: print(k,M[k],H[k][1:],N[k][1:])
