import json,math
o=(329.5,2.6,-92.5); yaw=(17.0574,9.8481); n=math.hypot(*yaw); d=(yaw[0]/n,yaw[1]/n)
k={}
for t in (5,10,14,18,22,30):
    a=math.radians(t); k[f"t{t:02d}"]={"oko":dict(x=o[0],y=o[1],z=o[2]),"cel":dict(x=round(o[0]+20*math.cos(a)*d[0],3),y=round(o[1]-20*math.sin(a),3),z=round(o[2]+20*math.cos(a)*d[1],3)),"fov":60}
json.dump({"wspolne":{"parametry":"weather=rain&look=full,elewacje&crowd=off&traffic=off","godzina":22},"kadry":k,"zdjecia":[{"kadry":list(k)}]},open("/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/pochyl.json","w"))
