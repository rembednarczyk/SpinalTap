"""Szkic bryły bez tekstury i bez pliku VRM: ton z normalnych rzeźby, przód i 35 stopni."""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import numpy as np,kob,malo
from PIL import Image
KEY=np.array([-.40,.52,.76]);KEY/=np.linalg.norm(KEY);O=[]
for p in (kob.MID,kob.FULL):
    K=kob.Sculpt(p);X=K.X;N=K.N;sh=malo.under(np.full(X.shape[:2],128.),X,N,p['lift']);b=(sh-128)/128*1.6
    for th in (0,35,60):
        t=np.radians(th);h=X[...,0]*np.cos(t)+X[...,2]*np.sin(t);de=-X[...,0]*np.sin(t)+X[...,2]*np.cos(t);y=X[...,1];n=N@KEY+b;c=np.where(n>.12,255,np.where(n>-.62,150,90))
        S=17;u=(250+(h-(0 if th==0 else 2.))*S).astype(int);v=(490-y*S).astype(int);k=(u>0)&(u<498)&(v>0)&(v<638);im=np.full((640,500),200,np.uint8);o=np.argsort(de[k])
        for a in(0,1):
            for e in(0,1): im[v[k][o]+a,u[k][o]+e]=c[k][o]
        O.append(im)
Image.fromarray(np.vstack([np.hstack(O[:3]),np.hstack(O[3:])])).save('po/_szkic.png')
