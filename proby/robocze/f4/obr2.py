"""obr.py OUT.png KLIP klatki katy KTO PLIK nazwa ... ('wzor' ok)"""
import sys; S='/tmp/claude-0/s/999399459739/scratchpad'; av=sys.argv[1:]; sys.argv=[sys.argv[0],'1','x','y']
sys.path.insert(0,S+'/f4'); import miara; from miara import *; from PIL import Image,ImageDraw
out,clip,fr,kat,who,plik=av[:6]; a.plik=plik; rows=[]; SZ=(260,250)
for name in av[6:]:
    P,b=load('rec' if name=='wzor' else name,who); wz=name=='wzor'; row=[]
    z=np.load(f'{D}/wzor/{who}/{clip}.npz') if wz else None
    for f in map(int,fr.split(',')):
        bones=P[clip][f]; p,flip=b.posed(bones)
        keep=np.isin(b.layer,('spodnie','koszula',gc.SHOES)+(() if wz else ('fartuch',))); t=b.t[keep]
        col=np.where(b.layer[keep]=='fartuch',0,np.where(b.layer[keep]=='spodnie',1,2)); C=np.array([[176,150,110],[70,86,120],[110,140,140]],float)
        if wz: c=z['p'][f].astype(float); t=np.concatenate([t,z['t']+len(p)]); col=np.concatenate([col,np.zeros(len(z['t']),int)]); p=np.concatenate([p,c])
        nn=np.zeros_like(p); fn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
        for k in range(3): np.add.at(nn,t[:,k],fn)
        nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12; h=np.array(bones['J_Bip_C_Hips']).reshape(4,4)[3,:3]
        for tn in map(int,kat.split(',')):
            im=Image.fromarray(raster.shaded(p,t,nn,lambda k,s:C[col[k]],tn,[h[0],h[1]-.17,h[2]*flip],.42,SZ)); ImageDraw.Draw(im).text((4,4),f'{dict([("przed:stala","dzis (stala)"),("przed:lancuszki-rzad","czesc 2"),("f5:n10","teraz"),("wzor","wzor")]).get(name,name)}, postac {who}, klatka {f}, kat {tn}',fill=(0,0,0)); row.append(np.asarray(im))
    rows.append(np.concatenate(row,1))
Image.fromarray(np.concatenate(rows,0)).save(out)
