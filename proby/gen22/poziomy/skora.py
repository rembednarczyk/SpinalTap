import json,struct,io
from PIL import Image
import numpy as np
for n in ["ganger"]:
    b=open(f"/home/user/SpinalTap/packages/app/public/models/{n}.vrm","rb").read()
    L=struct.unpack("<I",b[12:16])[0]; g=json.loads(b[20:20+L]); B=b[28+L:]
    m=[x for x in g["materials"] if "Body_00_SKIN" in x["name"]][0]
    im=g["images"][g["textures"][m["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]]; v=g["bufferViews"][im["bufferView"]]; o=v.get("byteOffset",0)
    a=np.asarray(Image.open(io.BytesIO(B[o:o+v["byteLength"]])).convert("RGB")).reshape(-1,3)
    c,k=np.unique(a//4,axis=0,return_counts=True); print(n,["#%02x%02x%02x"%tuple(x*4+2) for x in c[np.argsort(-k)[:4]]], "mediana #%02x%02x%02x"%tuple(np.median(a,0).astype(int)))
