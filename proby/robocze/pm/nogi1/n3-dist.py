import re,glob,os,shutil,subprocess
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
src=open(P+'/nogi2-dist.py').read()
src=src.replace("""new+'"oslona-ranny":{seed')""","""new+'"oslona-ranny":{seed')""")
exec(src)
for w in ('przed','po'):
    f=glob.glob(f'{P}/dist-film-{w}/assets/arena-main-*.js')[0]; s=open(f).read()
    m=re.search(r'[,{]oslona:(\{seed.*?aspect:2\.2\}\})',s); one=m.group(1)
    s=s.replace(',"oslona-ranny":{seed',',"oslona-cios2":'+one[:-1]+',hits:[110,152]},"oslona-cios3":'+one[:-1]+',hits:[122,143]},"oslona-ranny":{seed',1) if ',"oslona-ranny":{seed' in s else s.replace('"oslona-ranny":{seed','"oslona-cios2":'+one[:-1]+',hits:[110,152]},"oslona-cios3":'+one[:-1]+',hits:[122,143]},"oslona-ranny":{seed',1)
    a='this.steps++}step(){'; assert s.count(a)==1
    inj='this.steps++;let hh=this.situation.hits;if(hh&&hh.includes(this.steps)){let q=[...this.sim.world].find(o=>o.key==="arena-1");this.render.playEffect({kind:"stagger",entityId:q.id,duration:this.steps===hh[0]?.8:.45});this.render.playEffect({kind:"flinch",entityId:q.id})}}step(){'
    s=s.replace(a,inj); open(f,'w').write(s); print('ok',w, s.count('oslona-cios2'))
