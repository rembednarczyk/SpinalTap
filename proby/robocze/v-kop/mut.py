import subprocess,sys,os
root,which=sys.argv[1],sys.argv[2]
C=root+'/packages/engine/src/renderer/clips/cut-blow.ts';M=root+'/packages/engine/src/renderer/clips/move-clips.ts'
subprocess.run(['git','-C',root,'checkout','866ac8507','--',C,M],check=True)
mu={'own':(C,'move === "kick" && own && !air ?','move === "kick" && !air ?'),'air':(C,'move === "kick" && own && !air ?','move === "kick" && own ?'),
'wair':(M,'id === "kickFlying" && !sw.air ? HOP_IN','id === "kickFlying" ? HOP_IN'),'in04':(M,'const HOP_IN = 0.2;','const HOP_IN = 0.4;')}
T=['kick-sprint','blow-changes','blow-cut','npc-blows','move-clips','roll-blow','roll-landing','fists-stance','full-motion','feet-ground']
for n in which.split(','):
    f,a,b=mu[n];s=open(f).read();assert s.count(a)==1
    open(f,'w').write(s.replace(a,b))
    try:
        r=subprocess.run(['node_modules/.bin/vitest','run',*[f'packages/engine/test/{t}.test.ts' for t in T]],cwd=root,capture_output=True,text=True,timeout=500,env={**os.environ,'VITEST_MAX_WORKERS':'1','SEKI_COVERAGE':'off'})
        o=r.stdout+r.stderr
        print(n,r.returncode,[l.strip()[:170] for l in o.splitlines() if 'FAIL' in l or 'Tests ' in l or 'AssertionError' in l][:8],flush=True)
    except subprocess.TimeoutExpired: print(n,'timeout',flush=True)
    open(f,'w').write(s)
