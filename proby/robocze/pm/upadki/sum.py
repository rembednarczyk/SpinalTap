import subprocess,re,sys
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'
o=subprocess.run(['python3',K+'ea.py',*sys.argv[1:]],capture_output=True,text=True).stdout.split('\n')[1:]
M={}
for l in o:
    if not l: continue
    f=l.split('|');g=f[0].split();k=re.sub(r'^\w+/(stoi|kucki|[a-z]+\d*)','\\1',g[0]);st=re.match(r'[a-z]+',k)[0]
    ex=max(map(float,re.search(r'\((.*?)\)',f[3])[1].split()));b=min(int(x) for x in re.findall(r'([+-]\d+)@',f[4]));j=[int(x) for x in re.findall(r'(\d+)@',f[5])]
    v=float(f[6].split()[0]);n=float(f[7]);dr=float(f[1].split()[1])
    key=(st,g[1]);m=M.setdefault(key,[]);m.append((ex,-b,*j,v,n,-dr,g[0]))
print('stan upadek n | ponad klip maks (gdzie) | wstecz cm | kolano glowa stopa dlon cm/kl | bio m/s | noga | droga min')
for k,m in sorted(M.items()):
    w=max(m);print(*k,len(m),f"| {w[0]:.2f} {w[-1]} |",max(x[1] for x in m),'|',*[max(x[i] for x in m) for i in(2,3,4,5)],'|',max(x[6] for x in m),'|',max(x[7] for x in m),'|',-max(x[8] for x in m))
