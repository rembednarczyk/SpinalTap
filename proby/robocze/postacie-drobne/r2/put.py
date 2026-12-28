import sys,re,json,numpy as np
from scipy.spatial.transform import Rotation as Ro
x=json.loads(sys.argv[1]);base=np.array([[0,0,1],[0,1,0],[-1,0,0.]])
M=Ro.from_euler('yzx',x[:3],degrees=True).as_matrix()@base.T
f=lambda v,d=3:', '.join(('%.*f'%(d,a)).rstrip('0').rstrip('.') if float('%.*f'%(d,a)) else '0' for a in v)
r,t=['%g'%round(a,2) for a in x[11:13]]
l=f"  call: {{ hand: [{f([a/1000 for a in x[3:6]],4)}], phone: [{f([x[13]/1000,x[14]/1000,x[10]/1000],4)}], wide: [{f(M[:,0])}], screen: [{f(M[:,2])}], fingers: [{f(x[6:10],2)}], thumb: [[{r}, {r}], [{t}, {t}]] }},"
p='/home/user/SpinalTap/.claude/worktrees/postacie-drobne/packages/engine/src/renderer/activity-props.ts';s=open(p).read()
s=re.sub(r'  call: \{.*\},',lambda m:l,s);open(p,'w').write(s);print(l)
