import json,glob,numpy as np,math,sys
from PIL import Image,ImageDraw,ImageFont
R={}
for f in glob.glob('w.*.json'): R.update(json.load(open(f)))
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
S=[('Hips','Spine2',60),('Spine2','Neck',42),('Neck','Head',26),('LeftArm','RightArm',36),('LeftUpLeg','RightUpLeg',42),('LeftArm','LeftForeArm',24),('LeftForeArm','LeftHand',19),('RightArm','RightForeArm',24),('RightForeArm','RightHand',19),('LeftUpLeg','LeftLeg',33),('LeftLeg','LeftFoot',24),('LeftFoot','LeftToeBase',20),('RightUpLeg','RightLeg',33),('RightLeg','RightFoot',24),('RightFoot','RightToeBase',20)]
def row(n,ks,out,tyt):
    r=R['/root/mixamo/'+n]; P=np.array(r['klatki']); K={b:i for i,b in enumerate(r['kosci'])}
    w,h,z=230,400,200; W=Image.new('RGB',(w*len(ks),h*3+28),(226,232,238)); D=ImageDraw.Draw(W); D.text((8,5),tyt,fill=(0,0,0),font=F)
    for i,k in enumerate(ks):
        l=P[k,K['LeftUpLeg']]-P[k,K['RightUpLeg']]
        for j,ang in enumerate((25,-90,-155)):   # przod, prawy bok, tyl
            a=math.radians(ang); rgt=np.array([math.cos(a),math.sin(a),0]); dep=np.array([-math.sin(a),math.cos(a),0])
            p=P[k]-P[k,0]*[1,1,0]; x=p@rgt*z+w*i+w/2; y=28+h*(j+1)-12-p[:,2]*z; d=p@dep
            for a1,b1,t in sorted(S,key=lambda s:-(d[K[s[0]]]+d[K[s[1]]])):
                A,B=(x[K[a1]],y[K[a1]]),(x[K[b1]],y[K[b1]]); c=(214,90,60) if a1.startswith('Right') and 'Hand' in b1+a1 or a1=='RightArm' else (70,110,190) if a1.startswith('LeftArm') and b1!='RightArm' or a1=='LeftForeArm' else (120,128,140)
                for q,col in ((t+5,(30,30,36)),(t,c)):
                    q*=z/260; D.line([A,B],fill=col,width=int(q)); [D.ellipse([u-q/2,v-q/2,u+q/2,v+q/2],fill=col) for u,v in(A,B)]
                if b1=='Head': D.ellipse([B[0]-19,B[1]-34,B[0]+19,B[1]+12],fill=(150,158,170),outline=(30,30,36),width=2)
            if j==0: D.text((w*i+8,h-4),'%.2f s'%(k/r['fps']),fill=(0,0,0),font=F)
    W.save(out,quality=88)
row('weapons/Rifle Put Away.fbx',[0,8,16,24,32,38,44,50,60],'klip-put.jpg','Rifle Put Away: przod, prawy bok, tyl (prawa reka czerwona)')
row('weapons/Drawing Gun.fbx',[0,6,10,14,20,26,32,40,58],'klip-gun.jpg','Drawing Gun: przod, prawy bok, tyl (prawa reka czerwona)')
