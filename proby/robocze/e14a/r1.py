from rend import *
M='/home/user/SpinalTap/.claude/worktrees/e14a/packages/app/public/models/'
rows=[]
for f in ('base-female','mori'):
    p,t=prims(M+f+'.vrm',lambda m,n:m==1 and 'SKIN' in n)
    a=[pic(p,t,x,(0,.85,0),.9,(560,700)) for x in (0,90,180)]
    b=[pic(p,t,x,(0,.06,-.02),.11,(350,350),tilt=ti) for x,ti in ((0,20),(90,10))]
    rows.append(np.hstack(a+[np.vstack(b)]))
Image.fromarray(np.vstack(rows)).save('/root/wzor-seki/e14a/_r1.png')
