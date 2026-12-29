import json,struct,sys,io
from PIL import Image
import numpy as np
p=sys.argv[1]; b=open(p,"rb").read()
jl=struct.unpack("<I",b[12:16])[0]; j=json.loads(b[20:20+jl]); bin_=b[20+jl+8:]
for m in j["materials"]:
    if "Bottoms" in m["name"] or "Body" in m["name"]:
        t=m["pbrMetallicRoughness"].get("baseColorTexture"); print(m["name"],m.get("alphaMode"),t)
        if t:
            img=j["images"][j["textures"][t["index"]]["source"] if "source" in j["textures"][t["index"]] else list(j["textures"][t["index"]]["extensions"].values())[0]["source"]]
            bv=j["bufferViews"][img["bufferView"]]; d=bin_[bv.get("byteOffset",0):bv.get("byteOffset",0)+bv["byteLength"]]
            try:
                im=Image.open(io.BytesIO(d)).convert("RGBA"); im.save("/tmp/claude-0/s/999399459739/scratchpad/v-stopy-w/"+m["name"].split("(")[0].strip()[-30:].replace("/","_")+".png"); a=np.array(im)[...,3]; print(im.size,"holes",(a<128).mean())
            except Exception as e: print(e,img)
