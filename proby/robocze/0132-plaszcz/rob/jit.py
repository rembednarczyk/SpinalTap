import json,sys,numpy as np
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
for f in sys.argv[2:]:
    P=next(iter(json.load(open(O+f+'.poz.json')).values()))
    for clip in sys.argv[1].split(','):
        n=[k for k in P[clip][0] if k.startswith('J_Sheet_plaszcz') and k[-3:-2] in '01234' and k[-1] in '0123']
        q=np.array([[np.array(x[k])[12:15]/2 for k in n] for x in P[clip]]); h=np.array([np.array(x['J_Bip_C_Hips'])[12:15] for x in P[clip]]); q=q-h[:,None]
        s=np.linalg.norm(np.diff(q,2,axis=0),axis=2)*1000
        m=np.array([[np.array(x[k])[8:11] for k in n] for x in P[clip]]); a=np.linalg.norm(np.diff(m,axis=0),axis=2)
        print(f,clip,'pkt p99 %.0f max %.0f mm kl %d %s'%(np.percentile(s,99),s.max(),s.max(1).argmax(),n[s.max(0).argmax()]),'| obrot max %.2f %s kl %d'%(a.max(),n[a.max(0).argmax()],a.max(1).argmax()), 'srednio na klatke',np.round(s.max(1)[::10]).tolist())
