import json,math,copy
D='/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/'
k={**json.load(open(D+'k1.json')),**json.load(open(D+'k2.json'))}
def t(name,x,z,cx,cz,yaw): return {'oko':{'x':cx,'y':.7,'z':cz},'cel':{'x':x,'y':.45,'z':z},'fov':54,'seki':{'x':x,'z':z,'yaw':yaw}}
k['koi-bok1']=t('',315,-91,315.5,-89.06,math.pi/2)
k['klin-tyl']=t('',319.4,-74.6,319.9,-76.54,0)
k['ramen-tyl']=t('',314,-74.8,314.5,-76.74,0)
k['koi3-tyl']=t('',315,-89,315.4,-87.04,math.pi)
k['koi3-przod']=t('',315,-89,315.4,-87.04,0)
json.dump(k,open(D+'k3.json','w'))
