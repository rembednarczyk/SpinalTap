import sys;S='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/';sys.path[:0]=[S]
from pokaz import *
from PIL import Image
RK=Ry(-180)@KEY
sg=1
H1={**STOI,'J_Bip_C_Neck':Rx(12*sg),'J_Bip_C_Head':Rx(18*sg)};H2={**STOI,'J_Bip_C_Neck':Rx(-12*sg),'J_Bip_C_Head':Rx(-18*sg)}
UP={**STOI,**lr('UpperArm',Rz(-55)),**lr('LowerArm',np.eye(3)),**lr('Shoulder',Rz(-12))}
R=[]
for n in 'ABC':
    r=[render(laduj(n,p),180,size=440,ss=2,target=(0,1.33,.02),dist=2.,h=.34,sbox=1.1,bias0=.005,inkw=.8,key=RK) for p in(H1,H2)]
    q=laduj(n,UP);r+=[render(q,a,size=440,ss=2,target=(0,1.2,0),dist=3.,h=1.1,sbox=1.6,bias0=.005,inkw=.8,key=RK if a>90 else KEY) for a in(0,180)]
    R.append(r)
w,h=R[0][0].size;o=Image.new('RGB',(w*4,h*3))
for j,r in enumerate(R):
    for i,m in enumerate(r): o.paste(m.convert('RGB'),(i*w,j*h))
o.save(S+'ocena-wykonanie/abc_glowa_rece.png');print(o.size)
