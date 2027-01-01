import subprocess,sys,numpy as np
for f in sys.argv[1:]:
    b=subprocess.run(["ffmpeg","-v","error","-i",f,"-f","f32le","-"],capture_output=True);
    info=subprocess.run(["ffprobe","-v","error","-show_entries","stream=channels,sample_rate","-of","csv=p=0",f],capture_output=True,text=True).stdout.strip()
    sr,ch=(int(x) for x in info.split(",")[:2])
    x=np.frombuffer(b.stdout,np.float32).reshape(-1,ch).mean(1)
    w=int(.05*sr); e=np.convolve(x*x,np.ones(w)/w,'valid'); r=10*np.log10(e.max()+1e-12)
    S=np.abs(np.fft.rfft(x))**2; fr=np.fft.rfftfreq(len(x),1/sr)
    hi=S[fr>2500].sum()/S.sum()*100
    pk=np.abs(x).max()
    db=lambda v:20*np.log10(abs(v)+1e-9)
    print(f"{f:26s} {sr} {ch}ch {len(x)/sr:.3f}s peak {pk:.3f} clip {(np.abs(x)>=.999).sum()} rms50 {r:.1f} hi>2.5k {hi:.1f}% first {db(x[0]):.0f} max1ms {db(np.abs(x[:sr//1000]).max()):.0f} last {db(x[-1]):.0f} maxlast1ms {db(np.abs(x[-sr//1000:]).max()):.0f} t_peak {np.abs(x).argmax()/sr:.3f} dc {x.mean():.4f} maxjump {np.abs(np.diff(x)).max():.2f} err {b.stderr.decode()[:60]}")
