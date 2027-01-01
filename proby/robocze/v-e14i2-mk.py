import json,math
d=json.load(open('pm/kabury/shots-r2.json'))
o={}
o['pm']=d['pm']; o['gang']=d['gang']
def row(look,view,extra):
    yaws=[math.pi,2.2,-2.2,1.57,-1.57,0]
    return {"figs":[dict(view=view,look=look,yaw=y,at=[2-0.8*i,0,0],**extra) for i,y in enumerate(yaws)],"from":[0,1.35,6.2],"to":[0,1.0,0],"fov":0.25,"w":1800,"h":640}
G=d['hebi2']['figs'][0]; S=d['kurtkaB']['figs'][0]
o['gbieg']=row(G['look'],G['view'],{"speed":5})
o['gkuca']=row(G['look'],G['view'],{"crouch":1})
o['gcel']=row(G['look'],G['view'],{"drawn":True})
o['sbieg']=row(S['look'],S['view'],{"speed":5})
o['skuca']=row(S['look'],S['view'],{"crouch":1})
plain={"weapons":{"primary":"rifle","secondary":"pistol","melee":"blade","active":"secondary"},"garments":{},"implants":[]}
o['schod']=row(plain,S['view'],{"speed":1.5})
o['sbieg0']=row(plain,S['view'],{"speed":5})
o['skuca0']=row(plain,S['view'],{"crouch":1})
json.dump(o,open('v-e14i2-shots.json','w'))
