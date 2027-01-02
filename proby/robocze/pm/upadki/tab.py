import json,sys,math
def an(path):
    r={}
    for c in json.load(open(path)):
        R=c['rows'];n=len(R);stand=R[0]['low'];fps=c['fps']
        end=R[-1];h=end['hips'];hd=end['head'];
        d=[hd[0]-h[0],hd[2]-h[2]]
        way='przod' if d[1]>abs(d[0]) else 'tyl' if -d[1]>abs(d[0]) else 'prawo' if d[0]>0 else 'lewo'
        face='twarz' if end['fwd'][1]<-.5 else 'plecy' if end['fwd'][1]>.5 else 'bok'
        sl=[0,0];late=[0,0];best=0
        for i in (0,1):
            run=0
            for a,b in zip(R,R[1:]):
                fa,fb=a['feet'][i],b['feet'][i]
                on=max(fa['boot'],fb['boot'])<0.02
                pts=[math.hypot(fb[k][0]-fa[k][0],fb[k][2]-fa[k][2]) for k in 'at' if fb[k]]
                m=min(pts)
                if on:
                    if b['low']>0.35: sl[i]+=m; run+=m
                    else: late[i]+=m
                else: run=0
                best=max(best,run)
        J=lambda g:max(math.dist(g(a),g(b)) for a,b in zip(R,R[1:]))*fps
        r[(c['cast'],c['state'],c['way'],'glowa' if c['head'] else 'tulow')]=dict(pada=way,lezy=face,slizg=max(sl),ciag=best,lezac=max(late),biodra=math.hypot(h[0],h[2]),vb=J(lambda x:x['hips']),vr=max(J(lambda x:x['wrists'][0]),J(lambda x:x['wrists'][1])),vs=max(J(lambda x:x['feet'][0]['a']),J(lambda x:x['feet'][1]['a'])),nogi=min(x['apart'] for x in R),dlon=max(max(x['hand']) for x in R))
    return r
a=[an(p) for p in sys.argv[1:]]
for k in a[0]:
    print(' '.join(f'{x:7}' for x in k),' | '.join(f"{v['pada']:5} {v['lezy']:5} sl {v['slizg']:.2f}/{v['ciag']:.2f} lez {v['lezac']:.2f} bio {v['biodra']:.2f} v {v['vb']:.1f} r {v['vr']:.1f} s {v['vs']:.1f} nogi {v['nogi']:.3f} dl {v['dlon']:.3f}" for v in (x[k] for x in a if k in x)))
