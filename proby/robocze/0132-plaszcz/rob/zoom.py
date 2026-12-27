import json,sys; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc
from PIL import Image
f,clip,i,out=sys.argv[1:5]; b=gc.Ubrany(wz.O+f+'.vrm'); q=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))[clip][int(i)]
belt=json.load(open(wz.O+f+'.json'))['pasek_m']; h=np.array(q['J_Bip_C_Hips']).reshape(4,4)[3,:3]*[1,1,b.posed(q)[1]]+[0,.02,-.10]
Image.fromarray(np.concatenate([gc.view(b,q,t,h,.2,(480,480),own=(b.layer!=gc.HEAD)&(b.layer!=gc.SKIN)) for t in (0,45,90,60)],1)).save(out)
