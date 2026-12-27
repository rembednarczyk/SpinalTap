import re,glob,os,shutil,subprocess
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
for w in ('po',):
    d='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/oc/dist-film-'+w; shutil.rmtree(d,ignore_errors=True); subprocess.run(['cp','-rl',f'{P}/dist-{w}',d],check=True)
    f=[x for x in glob.glob(d+'/assets/arena-main-*.js')][0]; s=open(f).read(); os.remove(f)
    m=re.search(r'cios:\{seed:7,start:\{x:0,z:([^,]+),yaw:(\w+)\},enemies:(\[.*?\]),acts:',s); z,E,en=m.groups()
    cam=re.search(r'cios:\{.*?(camera:\{.*?aspect:1\.25\})',s).group(1)
    F=lambda name,mv='':f'{{name:"{name}",seconds:.1,hold:{{fire:!0{mv}}}}}'
    A=lambda name,t,h='':f'{{name:"{name}",seconds:{t}{h}}}'
    go=',hold:{moveZ:1}'
    bat='story:{flags:[],level:1,weapon:"baton"},'
    new=(f'"palka-seki":{{seed:7,start:{{x:0,z:{z},yaw:{E}}},enemies:{en},{bat}acts:[{A("stoi",.8)},{F("cios 1")},{A("cios 1",.35)},{F("cios 2")},{A("cios 2",.35)},{F("cios 3")},{A("cios 3",.8)}],frames:[1],{cam}}},'
      f'"cios-bieg":{{seed:7,start:{{x:-4,z:{z},yaw:{E}}},enemies:{en},acts:[{{name:"garda",seconds:.6,press:{{weaponSlot:3}}}},{A("bieg",.6,go)},{F("cios 1",",moveZ:1")},{A("cios 1",.3,go)},{F("cios 2",",moveZ:1")},{A("cios 2",.5,go)}],frames:[1],{cam}}},'
      f'"palka-bieg":{{seed:7,start:{{x:-4,z:{z},yaw:{E}}},enemies:{en},{bat}acts:[{A("garda",.6)},{A("bieg",.6,go)},{F("cios 1",",moveZ:1")},{A("cios 1",.3,go)},{F("cios 2",",moveZ:1")},{A("cios 2",.5,go)}],frames:[1],{cam}}},')
    assert s.count('"oslona-ranny":{seed')==1
    open(f,'w').write(s.replace('"oslona-ranny":{seed',new+'"oslona-ranny":{seed')); print(w,f,z,E)
