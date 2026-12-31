import subprocess,numpy as np
def cuts(f):
    w,h=330,26
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'crop={w}:{h}:0:0,format=gray','-f','rawvideo','-'],stdin=subprocess.DEVNULL,capture_output=True).stdout
    a=np.frombuffer(r,np.uint8).reshape(-1,h,w)>200
    return [0]+[i for i in range(1,len(a)) if (a[i]!=a[i-1]).sum()>60],len(a)
c1,_=cuts('film1.mp4'); c1=[x for x in c1 if x<=822]
c3,n3=cuts('film3.mp4'); print(c3[:30],n3)
seg=[('0',s,e) for s,e in zip(c1,c1[1:]) if not 256<=s<345]
street=[x for x in c3 if x>=590][0]
c=[x for x in c3 if x<street]+[street]
seg+=[('1',s,e) for s,e in zip(c,c[1:])]+[('1',street,n3)]
# bez plików tymczasowych: wycinki i pętle w jednym filtrze
f=[];lab=[]
for k in '01':
    n=sum(1 for g in seg if g[0]==k); f.append(f'[{k}:v]split={n}'+''.join(f'[s{k}{i}]' for i in range(n)))
cnt={'0':0,'1':0}
for j,(k,s,e) in enumerate(seg):
    L=2 if e-s<=34 else 0
    f.append(f'[s{k}{cnt[k]}]trim=start_frame={s}:end_frame={e},setpts=N/30/TB,loop=loop={L}:size={e-s}:start=0,setpts=N/30/TB[o{j}]'); cnt[k]+=1; lab.append(f'[o{j}]')
f.append(''.join(lab)+f'concat=n={len(seg)}:v=1[v]')
subprocess.run(['ffmpeg','-v','error','-y','-i','film1.mp4','-i','film3.mp4','-filter_complex',';'.join(f),'-map','[v]','-r','30','-c:v','libx264','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','ruch-obsady-dzis-i-nowe.mp4'],stdin=subprocess.DEVNULL,check=True)
