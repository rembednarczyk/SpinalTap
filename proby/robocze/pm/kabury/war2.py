import re
s=open('war.py').read(); s=s[:s.index("tot={k")]
exec(s)
rows=[]
for r,y,az in ((1.5,1.2,0),(1.5,1.2,90),(1.5,1.2,180),(1.5,1.2,225),(2.5,2.3,45),(2.5,.35,315)):
    a=np.radians(az+10); eye=c+np.array([np.sin(a)*r,y-.95,np.cos(a)*r]); M=look(eye,c,fov,16/9,.1,500); win=(440,840,60,620) if r<2 else (520,760,190,530)
    z0=raster(ms,M,1280,720,win,off2(2,0,0)); z1=raster(ms,M,1280,720,win,off2(0,0,0)); ji=[i for i,(m,_) in enumerate(ms) if m['name'].endswith('jacket-techwear')][0]
    pal=np.array([[30,30,30]]+[[90,100,160],[220,200,60],[200,60,200],[60,150,60],[230,170,130],[160,60,60],[110,60,60]]+[[200,200,200]]*5)
    def col(z): I=np.where(z[1]>=100,-2,z[1]); o=pal[np.clip(I,-1,11)+1]; o[z[1]>=100]=[255,255,255]; return o
    o0,o1=col(z0),col(z1); bad=(z0[1]==ji)&(z1[1]!=ji)&(z1[1]<100); o1[bad]=[255,0,0]; print(r,y,az,bad.sum(),(z0[1]==ji).sum(),[(ms[i][0]['name'][-26:],int(((z1[1]==i)&bad).sum())) for i in np.unique(z1[1][bad])])
    rows.append(Image.fromarray(np.vstack([o0,o1]).astype('uint8')).resize((260,728),0))
im=Image.new('RGB',(1560,728)); [im.paste(x,(i*260,0)) for i,x in enumerate(rows)]; im.save('zz5.png')
