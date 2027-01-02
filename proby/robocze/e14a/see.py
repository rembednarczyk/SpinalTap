from rend import *
import pickle,sys
g,dz=load('dzis.vrm')
b=pickle.load(open('cialo.pkl','rb'))
def asd(q): return dict(p=q.p,n=q.n,uv=q.uv,j=q.j,w=q.w,t=q.t,img=np.asarray(q.image),name=q.name)
def bare(body=None):
    body=[asd(q) for q in (body or b)]
    keep=[]
    for q in dz:
        if 'Tops' in q['name'] or 'Bottoms' in q['name'] : continue
        c=q['p'][q['t']].mean(1)
        if q['mesh']=='Body.baked' and 'Mech' in q['name']: continue
        q=dict(q)
        if 'Body_00_SKIN' in q['name']: q['t']=q['t'][(c[:,1]>1.34)&(np.abs(c[:,0])<.2)]
        keep.append(q)
    return body+keep
if __name__=='__main__':
    P=bare()
    Image.fromarray(np.hstack([view(g,P,x) for x in(0,45,90,180)])).save('/root/wzor-seki/e14a/_p.png')
    print({q['name'][-22:]:len(q['t']) for q in P})
