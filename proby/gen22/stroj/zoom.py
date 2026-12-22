import sys
from pokaz import *
def Z(n,yaw,t,h,size=700,pose=STOI,bez=(),ink=.8,pitch=0): return render(laduj(n,pose,bez=bez),yaw,pitch,size=size,ss=2,target=t,dist=2.,h=h,sbox=1.1,bias0=.005,inkw=ink,key=Ry(-yaw)@KEY if abs(yaw)>90 else KEY)
if __name__=='__main__':
    n=sys.argv[1];I=[Z(n,60,(.1,1.25,0),.35),Z(n,60,(.1,1.25,0),.35,ink=0),Z(n,60,(.1,1.25,0),.35,bez=('Accessory',)),Z(n,180,(0,1.28,0),.35)];sheet(I,2,H+'_t/zoom.png')
