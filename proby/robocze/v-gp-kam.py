import json,math
S='/tmp/claude-0/s/999399459739/scratchpad/'
G=json.load(open(S+'v-gp-G1.json'));K=json.load(open(S+'v-graffiti-k9.json'))
K['lokietka-dal']=dict(oko=dict(x=441,y=70,z=-240),cel=dict(x=433,y=1.4,z=-107),fov=12)
def cam(nm,x,z,d,fov=60,up=0,side=0):
  g=min(G,key=lambda g:math.hypot(g['x']-x,g['z']-z));n=(math.sin(g['yaw']),math.cos(g['yaw']));y=g['y']+g['lift']+g['h']/2
  K[nm]=dict(oko=dict(x=g['x']+n[0]*d+n[1]*side,y=y+up,z=g['z']+n[1]*d-n[0]*side),cel=dict(x=g['x'],y=y,z=g['z']),fov=fov);print(nm,g['n'],g['x'],g['z'],g['house'],g['w'])
cam('napis',710.79,334.09,6,60,.2,1);cam('remur',706.5,169.5,8,70,.2,2);cam('sciana0',-2.38,-263.72,9,70,.3,2);cam('nana',345.86,-41.8,7,60,.2,1)
json.dump(K,open(S+'v-gp-k2.json','w'))
