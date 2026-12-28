import json,statistics as st
S='/tmp/claude-0/s/999399459739/scratchpad/'
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'])
def L(*f): return {K(r):r for x in f for r in map(json.loads,open(S+x))}
base=L('v-rad5-d-base.out','v-rad5-f-base.out','r2rad-vb.out')
V={'v05':L('r2rad-1.out','r2rad-f1.out','r2rad-v05.out'),'v10':L('r2rad-v10.out'),'v15':L('r2rad-u.out','r2rad-v15.out')}
ks=[k for k in V['v10'] if k in base]
med=lambda d:[u['arr'] for k in ks for u in d[k]['units'] if u['arr']>=0]
for n,d in [('base',base)]+list(V.items()):
  a=med(d); print(n,len(a),round(st.median(a),2),round(sum(a)),'parked/wall S<140:',[(k[1],k[2],h['S'],h['kJ']) for k in ks for h in d[k]['hits'] if 45<h['S']<65 or h['who']=='parked' and n!='base'])
