import sys;sys.dont_write_bytecode=True;sys.path.insert(0,'glowaB')
import vrmio,numpy as np
v=vrmio.V(sys.argv[1]);J=v.J
for k in(0,1):
  s=J['skins'][k];M=v.A[s['inverseBindMatrices']].reshape(-1,16);n=[J['nodes'][j]['name'] for j in s['joints']]
  print([ (x,M[i,12:15].round(3).tolist(),v.wpos(s['joints'][i]).round(3).tolist()) for i,x in enumerate(n) if x in('J_Bip_C_Head','J_Bip_C_Neck','J_Bip_C_UpperChest','J_Bip_L_UpperArm')])
q=J['meshes'][0]['primitives'][0]['attributes'];print(v.A[q['JOINTS_0']].dtype,v.A[q['JOINTS_0']][:3],v.A[q['WEIGHTS_0']][:3])
