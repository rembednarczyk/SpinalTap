import json
from PIL import Image,ImageDraw
d=json.load(open("stick.json")); B=[("HeadTop_End","Neck"),("Neck","Spine1"),("Spine1","Hips"),("LeftArm","RightArm"),("LeftArm","LeftForeArm"),("LeftForeArm","LeftHand"),("LeftHand","LeftHandMiddle1"),("RightArm","RightForeArm"),("RightForeArm","RightHand"),("RightHand","RightHandMiddle1"),("LeftUpLeg","RightUpLeg"),("LeftUpLeg","LeftLeg"),("LeftLeg","LeftFoot"),("LeftFoot","LeftToeBase"),("RightUpLeg","RightLeg"),("RightLeg","RightFoot"),("RightFoot","RightToeBase")]
im=Image.new("RGB",(12*165,8*220),"white"); dr=ImageDraw.Draw(im); y=0
for k in d:
  for v in "bp":
    for i in range(12):
      f=d[k]["fr"][i*2]; s=1.15
      def P(j):
        x,h,z=f[j]; u=-z if v=="b" else x
        return (i*165+82+u*s, y+212-h*s)
      for a,b in B:
        if a in f and b in f: dr.line([P(a),P(b)],fill="red" if a.startswith("Left") and b.startswith("Left") else "black",width=4)
      dr.text((i*165+3,y+3),f"{k} {v} {i*2}/24",fill="blue")
    y+=220
im.save("stick.png")
