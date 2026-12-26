import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
import drape,pickle,chains
sheet,card,legs,legs_t,tw,at,names=pickle.load(open(D+'/who.pkl','rb'))
print(drape.STEPS)
for st in (12,10,11):
    B=drape.bones(at,names,drape.STEPS[st]); lap=drape.moved(legs,tw,B)[0]
    for bx,bz,kx,kz in ((0,0,0,0),(.03,.07,.02,.04),(.03,.044,.015,.04),(.02,.05,.005,.03),(.05,.06,.02,.04)):
        k=names.index('J_Bip_L_UpperLeg'); a,b=at['UpperLeg'],at['LowerLeg']; m=np.sign(a[0])
        a2=a+[bx*m,0,bz]; b2=b+[kx*m,0,kz]
        print(st,bx,bz,kx,kz,{p:np.round(chains.thick((lap-B[1][k])@B[0][k],legs_t,a2,b2,p),3).tolist() for p in (50,75,90)})
print()
for st in (12,10,11):
    B=drape.bones(at,names,drape.STEPS[st]); lap=drape.moved(legs,tw,B)[0]
    for bx,bz,kx,kz in ((0,.07,0,.03),(0,.0686,0,.0302)):
        k=names.index('J_Bip_L_UpperLeg'); a,b=at['UpperLeg'],at['LowerLeg']; m=np.sign(a[0])
        a2=a+[bx*m,0,bz]; b2=b+[kx*m,0,kz]
        print(st,bx,bz,kx,kz,{p:np.round(chains.thick((lap-B[1][k])@B[0][k],legs_t,a2,b2,p),3).tolist() for p in (25,50,75,90,95)})
