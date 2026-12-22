import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import pickle;from vrmio import *;from gbr import *
HB=os.path.dirname(os.path.abspath(__file__))+'/'
n=sys.argv[1];out=sys.argv[2];p=parts(HB+n+'.vrm',None,over=pickle.load(open(HB+n+'.pkl','rb')))
I=[render(p,a,size=560,ss=2,target=(0,1.45,-.01),h=.30) for a in(0,-40,-90,40,90)]+[render(p,180,size=560,ss=2,h=.20,target=(0,1.40,-.01),key=norm([.4,.52,.76]))]
sheet(I,3,HB+f'obiegi/{out}.png',['0','-40','-90','40','90','180'])
