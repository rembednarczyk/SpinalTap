import re,json
S="/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/"
t=open(S+"kadry-ci3.mjs").read()
i=t.index("const SCENY = ")+14; j=t.index(";\nconst scena"); z=json.loads(t[i:j])
import math
V=lambda x,y,zz:{"x":x,"y":y,"z":zz}
# phone, night, facing Neon Koi
k=z["kat"]; k["rozmiar"]=[844,390]
k["kadry"]={"tel3":{"oko":V(322,1.1,-72.8),"cel":V(322,0.6,-76),"fov":52},
 "telbok":{"oko":V(322.72+1.5*math.sin(0.9),1.0,-76+1.5*math.cos(0.9)),"cel":V(322.72,0.85,-76),"fov":40},
 "teltyl":{"oko":V(322.3,1.25,-79.0),"cel":V(322.5,0.7,-76),"fov":52}}
s=z["slonce"]
s["kadry"]={"twarz":{"oko":V(349-1.3*math.cos(0.6),0.95,-82.28-1.3*math.sin(0.6)),"cel":V(349,0.85,-82.28),"fov":32},
 "tyl":{"oko":V(351.6,1.2,-82.9),"cel":V(349,0.6,-82.9),"fov":56}}
c=z["klinika"]; c["kadry"]={"twarze":{"oko":V(323.4,0.95,-65.1),"cel":V(323.4,0.88,-66.3),"fov":60}}
open("moje.mjs","w").write(t[:i]+json.dumps(z)+t[j:])
