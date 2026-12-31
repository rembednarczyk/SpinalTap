import subprocess,os,sys
K='/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada-kontrola'
N={0: ('Kaito: wstawanie po ogłuszeniu', 90), 1: ('Goro: wstawanie po ogłuszeniu', 90), 2: ('Mori: wstawanie po ogłuszeniu', 90), 3: ('Ume: wstawanie po ogłuszeniu', 90), 4: ('Sachiko: wstawanie po ogłuszeniu', 90), 5: ('Kaito: śmierć w chodzie', 72), 6: ('Przechodzień: śmierć w chodzie', 72), 7: ('Ume: chód', 51), 8: ('Ume: bieg', 39), 9: ('Sachiko: chód', 51), 10: ('Sachiko: bieg', 39), 11: ('Kiku: chód', 51), 12: ('Kiku: bieg', 39), 13: ('Setsuko: chód', 51), 14: ('Setsuko: bieg', 39), 15: ('Ganger: nagłe zatrzymanie, 2 razy wolniej', 78), 16: ('Przechodząca z plecakiem: chód', 45), 17: ('Przechodząca z plecakiem: bieg', 36), 18: ('Kaito: po powaleniu', 78), 19: ('Goro: po powaleniu', 78), 20: ('Mori: po powaleniu', 78), 21: ('Ume: po powaleniu', 78), 22: ('Sachiko: po powaleniu', 78), 23: ('Kaito: śmierć w biegu', 72), 24: ('Ume: śmierć w chodzie', 72), 25: ('Sachiko: śmierć w biegu', 72)}
def cut(out,ids):
    inp=[];f=[];F='fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:'
    if not os.path.exists(F[9:-1]): F=''
    def t(s,x,y,z,c='white'): return f"drawtext={F}text='{s.replace(':',chr(92)+':').replace(',',chr(92)+',')}':x={x}:y={y}:fontsize={z}:fontcolor={c}:box=1:boxcolor=black@0.6:boxborderw=10"
    for k,n in enumerate(ids):
        for c in ('dzis','nowe'):
            d=f'{K}/klatki/{n:02d}-{c}'; assert len([x for x in os.listdir(d) if x.endswith('.jpg')])==N[n][1],(d)
            inp+=['-framerate','30','-i',d+'/%04d.jpg']
        f.append(f'[{2*k}:v][{2*k+1}:v]hstack,drawbox=x=638:y=0:w=4:h=720:color=white:t=fill,'+t(N[n][0],'(w-text_w)/2','16',40)+','+t('DZIŚ','320-text_w/2','h-66',46)+','+t('NOWE','960-text_w/2','h-66',46,'yellow')+f'[v{k}]')
    f.append(''.join(f'[v{k}]' for k in range(len(ids)))+f'concat=n={len(ids)}:v=1,format=yuv420p[o]')
    subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-r','30','-c:v','libx264','-crf','20','-preset','slow','-movflags','+faststart',out],stdin=subprocess.DEVNULL,check=True)
def ark(out,n,frames=None,w=200,cols=8):
    fr=frames or range(N[n][1]); L=len(fr); inp=[];f=[]
    # wiersze parami: dziś nad nowe
    rows=(L+cols-1)//cols; cells=[];lay=[]
    i=0
    for ci,c in enumerate(('dzis','nowe')):
        for j,x in enumerate(fr):
            inp+=['-i',f'{K}/klatki/{n:02d}-{c}/{x:04d}.jpg']
            h=int(w*720/640)
            f.append(f"[{i}:v]scale={w}:{h},drawtext=text='{c[0]}{x}':x=3:y=3:fontsize=14:fontcolor=yellow[c{i}]"); cells.append(f'[c{i}]')
            lay.append(f'{(j%cols)*w}_{(2*(j//cols)+ci)*h}'); i+=1
    f.append(''.join(cells)+f'xstack=inputs={i}:fill=black:layout={"|".join(lay)}[o]')
    subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(f),'-map','[o]','-frames:v','1','-q:v','4',out],stdin=subprocess.DEVNULL,check=True)
if __name__=='__main__':
    if sys.argv[1]=='film': cut(sys.argv[2],[int(x) for x in sys.argv[3].split(',')])
    else: ark(sys.argv[2],int(sys.argv[3]),eval(sys.argv[4]) if len(sys.argv)>4 else None,int(sys.argv[5]) if len(sys.argv)>5 else 200,int(sys.argv[6]) if len(sys.argv)>6 else 8)
