import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import time,pickle;from vrmio import *;from gbr import *;import gbr
HB=os.path.dirname(os.path.abspath(__file__))+'/'
def lad(m=None,**k): return parts(HB+'seki-glowa.vrm',m,over=pickle.load(open(HB+'seki-glowa.pkl','rb')),**k)
if __name__=='__main__':
    i=sys.argv[1];t=time.time();p=lad();I=[render(p,a,size=560,ss=2,target=(0,1.465,-.01)) for a in(0,35,90)]
    I+=[render(p,0,size=560,ss=2,h=.17,target=(0,1.43,-.01)),render(p,35,size=560,ss=2,h=.17,target=(0,1.43,-.01)),render(p,180,size=560,ss=2,h=.20,target=(0,1.41,-.01),key=norm([.4,.52,.76]))]
    sheet(I,3,HB+f'obiegi/{i}.png',['przód','trzy czwarte','bok','','','tył']);print(time.time()-t)
