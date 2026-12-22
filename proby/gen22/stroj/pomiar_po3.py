import sys;sys.path.insert(0,'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ocena-wykonanie/strona')
from pomiar import *
from PIL import Image
for n in('dzis','A','A_po','B','B_po','C','C_po'):
    v,o=dane('/home/user/SpinalTap/packages/app/public/models/seki.vrm' if n=='dzis' else S+n+'.vrm')
    sh=[x for x in o if 'Shoes' in x[0]][0];p=sh[2][np.unique(sh[5])];print(n,'buty y min',p[:,1].min().round(4),'x',p[:,0].min().round(3),'min |x|',np.abs(p[:,0]).min().round(4),'dlugosc',np.ptp(p[:,2]).round(3))
    b=[x for x in o if 'Bottoms' in x[0]][0];q=b[2][np.unique(b[5])]
    for y in(.1,.3,.6): k=abs(q[:,1]-y)<.02;print('   nogawka y',y,'min |x| mm',(np.abs(q[k][:,0]).min()*1000).round(1) if k.any() else None)
def lab(c):
    c=np.asarray(c,float)/255;c=np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92);X=c@np.array([[.4124,.2126,.0193],[.3576,.7152,.1192],[.1805,.0722,.9505]])/[.9505,1,1.089];f=np.where(X>.008856,np.cbrt(X),7.787*X+16/116);return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
# kontrast torsu i nog z tlem: 10 m (2,5) i 25 m (3,6)
for d,t in((2,'dzien 10'),(3,'dzien 25'),(5,'noc 10'),(6,'noc 25')):
    r={}
    for n in('dzis','A','A_po','B','B_po','C','C_po'):
        im=np.asarray(Image.open(S+f'gra/wyniki/{n}/odleglosci-{d}.png').convert('RGB'));L=lab(im);w=480
        def med(y0,y1,x0,x1): return np.median(L[y0:y1,x0:x1].reshape(-1,3),0)
        tor=med(190,250,225,265);leg=med(300,400,225,275);bt=med(190,250,20,120);bl=med(300,400,20,120);r[n]=(tor,)
        print(t,n,'tors-tlo dE',np.linalg.norm(tor-bt).round(1),'nogi-tlo dE',np.linalg.norm(leg-bl).round(1),'tors-nogi dE',np.linalg.norm(tor-leg).round(1),'L tors/nogi',tor[0].round(),leg[0].round())
