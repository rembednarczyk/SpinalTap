import subprocess,re
S='/tmp/claude-0/s/999399459739/scratchpad/'; K=S+'v5a-klatki/'
t=open(S+'v5a-wt/tools/animations/src/porownaj/film/shots.ts').read(); i=t.index('CROUCH_SHOTS'); t=t[i:t.index('];',i)]
names=re.findall(r'name: "([^"]+)"',t); print(len(names))
esc=lambda s:re.sub(r"([\\':,%])",r"\\\1",s)
lab=lambda s,x,y,z:f"drawtext=text='{esc(s)}':x={x}:y={y}:fontsize={z}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6"
inp=[];f=[];n=0
for k,name in enumerate(names):
    cols=['dzis','nowe'] if k>=12 else ['nowe']
    ps=[]
    for c in cols:
        inp+=['-framerate','30','-i',f'{K}{k:02d}-{c}/%04d.jpg']
        f.append(f"[{n}:v]{lab('dziś' if c=='dzis' else 'nowe','(w-text_w)/2','h-42',24)}[p{n}]"); ps.append(f'[p{n}]'); n+=1
    j=''.join(ps)+(f'hstack=inputs=2,' if len(ps)>1 else '')
    f.append(f"{j}pad=1280:720:(ow-iw)/2:0,{lab(name,16,14,26)}[v{k}]")
f.append(''.join(f'[v{k}]' for k in range(len(names)))+f'concat=n={len(names)}:v=1[out]')
r=subprocess.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',';'.join(f),'-map','[out]','-c:v','libx264','-pix_fmt','yuv420p','-crf','22','-movflags','+faststart',S+'v5a-film.mp4'],capture_output=True,text=True); print(r.returncode,r.stderr[-800:])
