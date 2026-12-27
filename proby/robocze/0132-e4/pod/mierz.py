import sys; sys.path[:0]=['tools/blender/characters','tools/blender/garments']
import numpy as np, io
from glb import Glb
from PIL import Image
import bodymeasure as bm
for f in ('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-przed.vrm','packages/app/public/models/ganger.vrm'):
    b=bm.Cialo(Glb(f)); g=b.glb; j={k.split('_')[-1]:v for k,v in b.joints.items() if '_R_' in k or '_C_' in k}
    print(f,'hand L',j['Hand'].round(4),'LowerArm',j['LowerArm'].round(4),'UpperArm',j['UpperArm'].round(4),'Foot',j['Foot'].round(3))
    for m in g.json['meshes']:
        for q in m['primitives']:
            nm=g.json['materials'][q['material']]['name']
            if 'Body_00_SKIN' in nm:
                t=g.array(q['indices']).reshape(-1,3).astype(int); u=np.unique(t); p=b.points[u]; uv=g.array(q['attributes']['TEXCOORD_0'])[u]
                im=np.asarray(Image.open(io.BytesIO(g.image(q['material']))).convert('RGB'))
                h=p[:,0]>abs(j['Hand'][0])-.005
                a=p[(p[:,0]>.45)]
                x0=abs(j['Hand'][0])
                if h.any():
                    s=p[h]; print(' hand len',(s[:,0].max()-x0).round(4),'breadth z', [ (round(x,3), np.ptp(s[np.abs(s[:,0]-x)<.012][:,2]).round(3),np.ptp(s[np.abs(s[:,0]-x)<.012][:,1]).round(3)) for x in np.arange(x0,x0+.18,.02) if (np.abs(s[:,0]-x)<.012).sum()>2])
                    fa=[(round(x,3),np.ptp(p[np.abs(p[:,0]-x)<.02][:,2]).round(3),np.ptp(p[np.abs(p[:,0]-x)<.02][:,1]).round(3)) for x in np.arange(abs(j['LowerArm'][0]),x0+.01,.03) if (np.abs(p[:,0]-x)<.02).sum()>2]; print(' forearm',fa)
                c=im[(uv[:,1]*im.shape[0]).astype(int).clip(0,im.shape[0]-1),(uv[:,0]*im.shape[1]).astype(int).clip(0,im.shape[1]-1)]
                for lab,mask in (('arm',(np.abs(p[:,0])>.35)&(np.abs(p[:,0])<x0)),('hand',h)):
                    if mask.any(): print(' ',lab,mask.sum(),'median col',np.median(c[mask],0),im.shape, 'tris hand', (np.abs(b.points[t][:,:,0]).min(1)>x0-.005).sum())
    for i in range(len(g.json['materials'])): 
        mt=g.json['materials'][i]; print(i,mt['name'],mt.get('emissiveFactor'),mt.get('emissiveTexture'),mt.get('normalTexture'),mt.get('occlusionTexture'),mt['pbrMetallicRoughness'])
    if 'mori' in f:
        q=g.json['meshes'][0]['primitives'][0]; im=np.asarray(Image.open(io.BytesIO(g.image(q['material']))).convert('RGB')); uv=g.array(q['attributes']['TEXCOORD_0']); p=g.array(q['attributes']['POSITION']); n=(p[:,1]<1.45); c=im[(uv[n,1]*im.shape[0]).astype(int).clip(0,im.shape[0]-1),(uv[n,0]*im.shape[1]).astype(int).clip(0,im.shape[1]-1)]; print('neck colour',np.median(c,0), 'wzrost',p[:,1].max())
