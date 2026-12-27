import subprocess,sys
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
N=[f'{c}, {s}' for c in ('stanie','chód','bieg','zwrot','siad','kucanie') for s in ('z przodu','z boku')]+[f'{c}, {s}' for c in ('chód','bieg') for s in ('od tyłu','ze skosa')]
inp=[];f=[]
L=lambda t,x,y,z:"drawtext=text='%s':x=%s:y=%s:fontsize=%d:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6"%(t.replace(',','\\,'),x,y,z)
order=[0,1,2,3,12,13,4,5,14,15,6,7,8,9,10,11]
for m,n in enumerate(order):
    for b in ('klatki3','klatki4'):
        for w in (0,1): inp+=['-framerate','30','-i',f'{O}{b}/{n:02d}-{w}/%04d.jpg']
    k=m*4; f.append(f'[{k}:v][{k+1}:v]hstack[a{m}];[{k+2}:v][{k+3}:v]hstack[b{m}];[a{m}][b{m}]vstack,'+L(N[n],16,14,28)+','+L('przed','(w-text_w)/2',14,22)+','+L('po','(w-text_w)/2',654,22)+','+L('mężczyzna, 184 cm',16,'h-40',20)+','+L('kobieta, 150 cm','w/2+16','h-40',20)+f',format=yuv420p,setsar=1[v{m}]')
g=';'.join(f)+';'+''.join(f'[v{m}]' for m in range(16))+'concat=n=16:v=1[out]'
r=subprocess.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',g,'-map','[out]','-c:v','libx264','-threads','2','-crf',sys.argv[1],'-pix_fmt','yuv420p','-movflags','+faststart',O+'../film4.mp4'],capture_output=True,text=True); print(r.stderr[-1500:])
