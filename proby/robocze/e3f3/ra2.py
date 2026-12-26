import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
import drape,pickle
sheet,card,legs,legs_t,tw,at,names=pickle.load(open(D+'/who.pkl','rb'))
for lift in (0,20,40,60,81,95):
    st=(lift,lift,3,lift,lift); B=drape.bones(at,names,st); lap=drape.moved(legs,tw,B)[0]
    for bone,a,b in (('J_Bip_L_UpperLeg','UpperLeg','LowerLeg'),('J_Bip_L_LowerLeg','LowerLeg','Foot')):
        k=names.index(bone); a,b=at[a],at[b]; p=(lap-B[1][k])@B[0][k]
        way=b-a; share=(p-a)@way/(way@way); off=p-a-share[:,None]*way; far=np.linalg.norm(off,axis=1)
        own=np.sign(legs[:,0])==np.sign(a[0]); r=[]
        for lo in (-.1,0,.1,.2,.3,.5,.7,.8,.9,1.0):
            m=own&(off[:,2]<-.8*far)&(share>=lo)&(share<lo+.1); r.append(np.round([np.median(far[m]),far[m].max()],3) if m.any() else None)
        print(lift,bone[6:],r)
