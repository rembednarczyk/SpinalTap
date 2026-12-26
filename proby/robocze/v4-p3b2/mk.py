import json,math
S='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
W=json.load(open(S+'/v-p3b2/kadry.json')); W.update(json.load(open(S+'/pm/p3b2/kadry.json')))
def off(n,o,c,fov):
    d=math.hypot(c[0]-o[0],c[2]-o[2]); sx=-(c[2]-o[2])/d; sz=(c[0]-o[0])/d
    for i in range(3):
        W[f'{n}{i}']={'oko':{'x':o[0]+sx*.03*i,'y':o[1],'z':o[2]+sz*.03*i},'cel':{'x':c[0]+sx*.03*i,'y':c[1],'z':c[2]+sz*.03*i},'fov':fov,'przes':0}
off('n14',(296,1.6,-78.5),(279.2,7.5,-75.9),55)
W['zz1']={'oko':{'x':300,'y':1.6,'z':-79},'cel':{'x':270,'y':8,'z':-73},'fov':55,'przes':0}
W['zz2']={'oko':{'x':330,'y':20,'z':-80},'cel':{'x':300,'y':14,'z':-70},'fov':60,'przes':0}
W['zz3']={'oko':{'x':345,'y':1.6,'z':-90},'cel':{'x':391,'y':8,'z':-98},'fov':50,'przes':0}
json.dump(W,open('kadry.json','w'))
