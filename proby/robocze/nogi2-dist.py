# sytuacje do filmu dopisane w zbudowanej arenie (tylko dane i drugie trafienie)
import re,glob,shutil,subprocess
S='/tmp/claude-0/s/999399459739/scratchpad/'
for w,src in (('przed',S+'pm/nogi1/dist-przed'),('po',S+'pm/nogi1/dist-po')):
    d=f'{S}nogi2-dist-film-{w}'; shutil.rmtree(d,ignore_errors=True); subprocess.run(['cp','-r',src,d],check=True)
    f=glob.glob(d+'/assets/arena-main-*.js')[0]; s=open(f).read()
    z,E,en=re.search(r'cios:\{seed:7,start:\{x:0,z:([^,]+),yaw:(\w+)\},enemies:(\[.*?\]),acts:',s).groups()
    cam=re.search(r'cios:\{.*?(camera:\{.*?aspect:1\.25\})',s).group(1)
    osl=re.search(r'[,{]oslona:(\{seed.*?aspect:2\.2\}\})',s).group(1)
    ran=re.search(r'"oslona-ranny":(\{seed.*?aspect:1\.45\}\})',s).group(1)
    r2=re.sub(r'x:[^,]+(,z:[^,]+,yaw:[^,]+,health:)[^}]+\}',r'x:1.2\g<1>.12}',ran,1); assert r2!=ran
    r2=re.sub(r'acts:\[.*?\],frames',r'acts:[{name:"wchodzi ranny",seconds:3,hold:{aim:!0}}],frames',r2,1)
    r2=re.sub(r'frames:\[.*?\]','frames:[1]',r2,1)
    bat='story:{flags:[],level:1,weapon:"baton"},'
    def pal(more): return (f'{{seed:7,start:{{x:-4,z:{z},yaw:{E}}},enemies:{en},{bat}acts:[{{name:"garda",seconds:.6}},{{name:"bieg",seconds:.9,hold:{{moveZ:1}}}},'
      +(f'{{name:"cios",seconds:{more}/60,hold:{{moveZ:1,fire:!0}}}},' if more else '{name:"cios i stop",seconds:.1,hold:{fire:!0}},')+f'{{name:"stop",seconds:.8}}],frames:[1],{cam}}}')
    new=f'"n2-zamach":{pal(4)},"n2-cios-stop":{pal(0)},"n2-ranny":{r2},"n2-slabsze":{osl[:-1]},hits:[110,124]}},'
    k='"oslona-ranny":{seed'; assert s.count(k)==1
    s=s.replace(k,new+k)
    a='this.steps++}step(){'; assert s.count(a)==1
    s=s.replace(a,'this.steps++;let hh=this.situation.hits;if(hh&&hh.includes(this.steps)){let q=[...this.sim.world].find(o=>o.key==="arena-1");this.render.playEffect({kind:"stagger",entityId:q.id,duration:this.steps===hh[0]?.8:.3});this.render.playEffect({kind:"flinch",entityId:q.id})}}step(){')
    open(f,'w').write(s); print(w,z,E,s.count('n2-slabsze'),r2[:300])
