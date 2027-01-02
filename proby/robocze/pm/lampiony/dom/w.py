exec(open('/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/dom/p.py').read())
import subprocess
def ray(k,x,y):
    o=np.array([k['oko'][c] for c in'xyz']);g=np.array([k['cel'][c] for c in'xyz'])-o;g/=np.linalg.norm(g);r=np.array([g[2],0,-g[0]]);r/=np.linalg.norm(r);u=np.cross(g,r);f=360/math.tan(math.radians(k['fov']/2))
    return o,(g+r*(x-640)/f-u*(y-360)/f)
for n,x,y in(('twarz',628,325),('szyja',622,372),('dlon',725,368),('koniec',740,372)):
    o,d=ray(K['mural15'],x,y);t=(-72.5-o[2])/d[2];print(n,(o+d*t).round(2), 'px w mural',cam(K['mural'])((o+d*t)[None])[0].round())
for x,y in((575,205),(600,180),(625,155),(655,125)):
    o,d=ray(K['ceb'],x,y);print('ceb',(o+d/np.linalg.norm(d)*20).round(2))
m=subprocess.run(['git','-C','/home/user/SpinalTap/.claude/worktrees/lampiony','show','origin/main:packages/engine/src/renderer/mapcity/lantern-lines.ts'],capture_output=True,text=True).stdout
LM=[line(x) for x in re.findall(r'^    \[([-\d., null]+)\],',m,re.M)]
for i,(a,b) in enumerate(zip(LM,L)):
    f=lambda l:spots(l[:9])[1]
    pa,pb=f(a),f(b)
    if 346<=a[0]<=370: print(i,'x',a[0],'najniżej main',pa[:,1].min().round(2),'teraz',pb[:,1].min().round(2))
