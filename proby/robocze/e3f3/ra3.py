import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
import drape,pickle
sheet,card,legs,legs_t,tw,at,names=pickle.load(open(D+'/who.pkl','rb'))
sh=np.random.default_rng(0).dirichlet([1,1,1],12*len(legs_t)); tr=np.repeat(legs_t,12,0)
D_=lambda x:np.einsum('nk,nkc->nc',sh,x[tr])
for lift in (0,20,40,60,81):
    B=drape.bones(at,names,(lift,lift,3,lift,lift)); lap=drape.moved(legs,tw,B)[0]
    for bone,a,b in (('J_Bip_L_UpperLeg','UpperLeg','LowerLeg'),('J_Bip_L_LowerLeg','LowerLeg','Foot')):
        k=names.index(bone); a,b=at[a],at[b]; p=D_((lap-B[1][k])@B[0][k]); own=np.sign(D_(legs)[:,0])==np.sign(a[0])
        way=b-a; share=(p-a)@way/(way@way); off=p-a-share[:,None]*way; far=np.linalg.norm(off,axis=1)
        ang=np.degrees(np.arctan2(off[:,0]*np.sign(a[0]),-off[:,2]))
        for lo,hi in ((-20,20),(40,80),(-60,-30)):
            r=[]
            for s in (0,.12,.25,.4,.6,.8,.9,1):
                m=own&(ang>lo)&(ang<hi)&(abs(share-s)<.05)&(far<.17); r.append(round(float(np.median(far[m])),3) if m.sum()>3 else None)
            print(lift,bone[6:],(lo,hi),r)
