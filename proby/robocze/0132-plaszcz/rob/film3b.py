import subprocess,sys
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
N=[f'{c}, {s}' for c in ('stanie','chód','bieg','zwrot','siad','kucanie') for s in ('z przodu','z boku')]; T=[2.5,2.5]+[4]*6+[4.5]*4
inp=[];f=[]
L=lambda t,x,y,z:"drawtext=text='%s':x=%s:y=%s:fontsize=%d:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6"%(t.replace(',','\\,'),x,y,z)
for n,name in enumerate(N):
    i=len(inp)//6
    for b in ('klatki-w9','klatki3'):
        for w in (0,1): inp+=['-framerate','30','-t',str(T[n]),'-i',f'{O}{b}/{n:02d}-{w}/%04d.jpg'][:0]+['-framerate','30','-i',f'{O}{b}/{n:02d}-{w}/%04d.jpg']
    k=n*4; f.append(f'[{k}:v][{k+1}:v]hstack[a{n}];[{k+2}:v][{k+3}:v]hstack[b{n}];[a{n}][b{n}]vstack,'+L(name,16,14,28)+','+L('wzór (Blender)','(w-text_w)/2',14,22)+','+L('silnik gry','(w-text_w)/2',654,22)+','+L('mężczyzna, 184 cm',16,'h-40',20)+','+L('kobieta, 150 cm','w/2+16','h-40',20)+f',format=yuv420p,setsar=1[v{n}]')
g=';'.join(f)+';'+''.join(f'[v{n}]' for n in range(12))+'concat=n=12:v=1[out]'
r=subprocess.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',g,'-map','[out]','-c:v','libx264','-threads','2','-crf',sys.argv[1],'-pix_fmt','yuv420p','-movflags','+faststart',O+'../film3.mp4'],capture_output=True,text=True); print(r.stderr[-1500:])
