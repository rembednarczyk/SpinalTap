import json,os
O='/tmp/claude-0/s/999399459739/scratchpad/v-obch2-out/'
def L(w):
  r=json.load(open(O+'n-%s/v-obch2-n.json'%w)); r=r.get('result',r); return {(x['r'],x['N'],x['seed']):x for x in map(json.loads,r['rows'])}
A,B=L('h'),L('b'); n=len(A); print(n,'ciosy',sum(x['blow']>=0 for x in A.values()),sum(x['blow']>=0 for x in B.values()),'zaw',sum(x['foes'][0]['rev'] for x in A.values()),sum(x['foes'][0]['rev'] for x in B.values()),'pchania',sum(x['foes'][0]['pc'] for x in A.values()),sum(x['foes'][0]['pc'] for x in B.values()))
print('sceny z pchaniem >200 krokow:',sum(x['foes'][0]['pc']>200 for x in A.values()),sum(x['foes'][0]['pc']>200 for x in B.values()),'nulGap>100:',sum(x['nulGap']>100 for x in A.values()),'nul>100',sum(x['nul']>100 for x in A.values()))
for w in (.65,.7,.75): 
  K=[k for k in A if A[k]['wide']==w]; print(w,len(K),sum(A[k]['blow']>=0 for k in K),sum(B[k]['blow']>=0 for k in K),'nulGap>100',sum(A[k]['nulGap']>100 for k in K))
for k in A:
  a,b=A[k],B[k]; f,g=a['foes'][0],b['foes'][0]
  if a['nulGap']>60 or a['blow']<0<=b['blow'] or f['pc']>200 or f['rev']>6: print(k,a['wide'],'nul',a['nul'],a['nulGap'],'blow',a['blow'],b['blow'],f,'|',g)
