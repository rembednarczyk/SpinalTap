import json,glob,re,sys
for d in sorted(glob.glob(sys.argv[1]+'/skrypty/*')):
    t=open(d+'/log.txt').read(); print('###',d.split('/')[-1],re.search('cpu .*',t)[0])
    R=json.load(open(d+'/pomiar.json')) if glob.glob(d+'/pomiar.json') else []
    for b,r in zip(t.split('\n-- ')[1:],R):
        h=b.split('\n')[0][:30]; T=re.findall(r'   (\S.*?) x(\d+) user ([\d.]+) sys ([\d.]+)',b)
        m=re.search(r"== (.*?), start ([\d.]+) s, razem (\d+)",b)
        g=sum(float(u)+float(s) for k,n,u,s in T if k.startswith('gpu-process'))
        w=[e for e in r['log'] if e['what'].startswith('capture')]
        print(f"{m[1]:32} start {m[2]} shot {int(m[3])/1000:.1f} | {h} gpu {g:.0f} |",' '.join(f"{k.replace('chrome-headless','main').replace('chrome-headles','browser')}:{float(u)+float(s):.0f}" for k,n,u,s in T if re.match("browser.main|chrome-headles.chrome-headless|renderer.Compositor",k)))
