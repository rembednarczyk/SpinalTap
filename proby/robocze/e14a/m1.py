from b1 import *
from rend import *
bp=weld(*zip(*b[:3]));mf=weld(*zip(*m[1:2]))
fld=shape.Field(model.Figure(R+'tools/blender/characters/chars/seki/baza.vrm'))
g,dz=load('dzis.vrm')
P=shape.figured(fld(bp[0]))
def cut(p,t,y):
    q=p[t]-[0,y,0];o=[]
    for a,c in((0,1),(1,2),(2,0)):
        u,v=q[:,a],q[:,c];k=(u[:,1]<0)!=(v[:,1]<0);s=-u[k,1]/(v[k,1]-u[k,1]);o.append(u[k]+(v[k]-u[k])*s[:,None])
    return np.concatenate(o)[:,[0,2]]
T=[q for q in dz if 'Tops' in q['name']][0];B=[q for q in dz if 'Bottoms' in q['name']][0]
def ext(c):
    return (c.min(0)*1000).round().astype(int).tolist()+(c.max(0)*1000).round().astype(int).tolist() if len(c) else None
if __name__=='__main__':
    print('y  body[x0 z0 x1 z1] cloth; legs: left leg')
    main=model.pieces(model.Part(T['p'],None,None,None,None,T['t']));
    for y in np.r_[.84:1.27:.03]:
        c=cut(P,bp[1],y);c=c[np.abs(c[:,0])<.17];big=T['t'][main==np.bincount(main).argmax()]
        d=cut(T['p'],big,y);d=d[np.abs(d[:,0])<(.17 if y>1.18 else .3)];e=cut(B['p'],B['t'],y)
        print(round(y,3),ext(c),'kurtka',ext(d),'spodnie',ext(e))
    for y in np.r_[.14:.84:.05]:
        c=cut(P,bp[1],y);c=c[c[:,0]<0];e=cut(B['p'],B['t'],y);e=e[e[:,0]<0];print(round(y,3),ext(c),ext(e),'os',np.round(np.array(fld.axis_now(np.array(y)))*1000))
    sh=[q for q in dz if 'Eye_Mech' in q['name'] and q['mesh']=='Body.baked'][0]
    for y in(.03,.05,.07,.1,.13,.16,.2,.235):
        c=cut(sh['p'],sh['t'],y);c=c[c[:,0]<0];d=cut(P,bp[1],y);d=d[d[:,0]<0];print('but',y,ext(c),'stopa',ext(d))
    uvb=raw
