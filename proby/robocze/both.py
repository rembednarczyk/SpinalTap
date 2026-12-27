import json,statistics as st
S='/tmp/claude-0/s/999399459739/scratchpad/'
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('next'),r.get('wreck'))
A=[];B=[]
for k in 'p n2 n q'.split():
  L=lambda v:{K(r):r for r in map(json.loads,open(S+f'rad2-{k}-{v}.out'))}
  b,p=L('base'),L('po4'); a0=[];a1=[]
  for q in b:
    if q not in p: print('brak',q); continue
    ub,up=b[q]['units'],p[q]['units']
    if len(ub)!=len(up): print(k,'units differ',q,len(ub),len(up))
    for x,y in zip(ub,up):
      if x['arr']>=0 and y['arr']>=0: a0.append(x['arr']);a1.append(y['arr'])
      elif x['arr']!=y['arr']: print(k,q,x['arr'],y['arr'])
  A+=a0;B+=a1
  rt=[j/i-1 for i,j in zip(a0,a1) if i]
  print(k,len(b),len(a0),st.median(a0),st.median(a1),'suma',round(sum(a0)),round(sum(a1)),'med ratio',round(st.median(rt),3))
print(len(A),st.median(A),st.median(B),sum(A),sum(B))
