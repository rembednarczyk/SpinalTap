import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import glowa as gl;from obieg import *
R=gl.Rys();[R.fill(p,'#ffffff',True,False) for p in gl.POW]
S=Image.new('L',R.size)
for m,_,_ in R.w: S=Image.fromarray(np.maximum(np.asarray(S),np.asarray(m)))
S=S.crop((2000,800,4000,1900)).convert('RGB').resize((640,352))
v=V(HB+'seki-glowa.vrm');a=v.img(v.tex(v.mat('FaceEyeline'))).getchannel('A').convert('RGB').resize((640,640))
q=v.J['meshes'][0]['primitives'];p=lad();I=Image.new('RGB',(1920,1000));I.paste(S,(0,0));I.paste(a,(0,360));I.paste(render(p,0,size=640,ss=2,h=.17,target=(0,1.43,-.01),shadows=False),(640,0))
f=[x for x in p if 'Hair' not in x.name];I.paste(render(f,0,size=640,ss=2,h=.17,target=(0,1.43,-.01)),(1280,0));I.save(HB+'_t/dbg.png')
