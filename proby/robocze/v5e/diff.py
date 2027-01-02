import subprocess,numpy as np
F="/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/film-koniec2.mp4"
W,H=320,180
d=subprocess.run(["ffmpeg","-v","error","-i",F,"-vf",f"scale={W}:{H}","-f","rawvideo","-pix_fmt","gray","-"],capture_output=True).stdout
a=np.frombuffer(d,np.uint8).reshape(-1,H,W).astype(float)
print(a.shape)
def D(x0,x1):
    r=a[:,85:165,x0:x1]; return np.abs(r[1:]-r[:-1]).mean((1,2))
l,r=D(40,120),D(200,280)
for n,s in (("lewo",288),("prawo",432),("przod",576),("tyl",720)):
    for m,x in (("dzis",l),("nowe",r)):
        seg=x[s+1:s+143]
        # spike: against the median of neighbours
        sp=[(seg[i]/max(.3,np.median(seg[max(0,i-4):i+5])),i) for i in range(len(seg))]
        sp.sort(reverse=True)
        print(n,m,"maks %.1f med %.1f"%(seg.max(),np.median(seg)),"skoki",[("%.1f"%a,i) for a,i in sp[:4]])
for m,x in (("dzis",l),("nowe",r)):
    seg=x[:287]; i=np.argsort(-seg)[:6]; print("tempo gry",m,"maks",[(int(k),round(seg[k],1)) for k in i],"med",round(np.median(seg),1))
