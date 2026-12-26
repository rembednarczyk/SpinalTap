import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
import drape,pickle
sheet,card,legs,legs_t,tw,at,names=pickle.load(open(D+'/who.pkl','rb'))
most=[float(x) for x in sys.argv[1].split(',')]  # percentyl wyprostowana, zgieta
L=spec(D+'/mori/c4.vrm')['legs']
sh=np.random.default_rng(0).dirichlet([1,1,1],12*len(legs_t)); tr=np.repeat(legs_t,12,0); dn=lambda x:np.einsum('nk,nkc->nc',sh,x[tr])
seat=drape.bones(at,names,drape.STEPS[12]); lap=drape.moved(legs,tw,seat)[0]
for l in L[:4]:
    bone=l['bone']; s=1 if '_L_' in bone else -1; k=names.index(bone)
    a,b=(at[n]*[s,1,1] for n in (('UpperLeg','LowerLeg') if 'Upper' in bone else ('LowerLeg','Foot')))
    def thick(p,m):
        way=b-a; share=(p-a)@way/(way@way); off=p-a-share[:,None]*way; far=np.linalg.norm(off,axis=1)
        seen=(np.sign(p[:,0])==np.sign(a[0]))&(off[:,2]<-.3*far)&(off[:,0]*np.sign(a[0])>-.3*far)
        return [round(float(np.percentile(far[seen&(np.abs(share-q)<.18)],m)),4) for q in (.12,.88)]
    if len(sys.argv)>2: l['radius']=thick(dn(legs),most[0])
    l['bent']=thick(dn((lap-seat[1][k])@seat[0][k]),most[1])
print(json.dumps(L,separators=(',',':')))
