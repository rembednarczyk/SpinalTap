from rend import *
g,a=load('dzis.vrm')
Image.fromarray(np.hstack([view(g,a,x) for x in(0,45,90,180)])).save('/root/wzor-seki/e14a/_r2.png')
b=[q for q in a if 'Body_00_SKIN' in q['name'] or 'Eye_Mech' in q['name']]
Image.fromarray(np.hstack([view(g,b,x) for x in(0,90,180,270)])).save('/root/wzor-seki/e14a/_r3.png')
