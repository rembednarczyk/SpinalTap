import json,sys,os
O=os.path.dirname(os.path.abspath(__file__))+'/'
def L(p):
  r=json.load(open(p)); r=r.get('result',r); return {(x['r'],x['N'],x['seed']):x for x in map(json.loads,r['rows'])}
m=sys.argv[1]; A,B=L(O+m+'-h/v-obch2-a.json'),L(O+m+'-b/v-obch2-a.json')
def ag(D,key):
  a={}
  for x in D.values():
    v=a.setdefault(x[key],[0,0,0,0,0.,0]); v[0]+=1; v[1]+=x['blow']>=0; v[2]+=sum(f['rev'] for f in x['foes']); v[3]+=sum(f['pc'] for f in x['foes']); v[4]+=x['ms']; v[5]=max(v[5],x['p1'])
  return {k:v[:4]+[round(v[4]/v[0],2),v[5]] for k,v in sorted(a.items())}
for key in ('wide','N'):
  a,b=ag(A,key),ag(B,key); print(key,'[n,ciosy,zawrotki,kroki pchania,ms,p1] zmiana | main')
  for k in a: print(k,a[k],'|',b.get(k))
print('stracone:',[(k,A[k]['wide'],A[k]['foes'][0],B[k]['blow']) for k in A if k in B and A[k]['blow']<0<=B[k]['blow']])
print('zyskane:',len([k for k in A if k in B and B[k]['blow']<0<=A[k]['blow']]))
print('petle:',[(k,A[k]['wide'],A[k]['blow'],[ (f['rev'],f['pc'],f['near'],f['last']) for f in A[k]['foes'] if f['rev']>6],[f['rev'] for f in B[k]['foes']] if k in B else None) for k in A if any(f['rev']>6 for f in A[k]['foes'])])
