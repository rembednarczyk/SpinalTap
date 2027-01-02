import subprocess,sys
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/klatki5/'
out=sys.argv[1];w=int(sys.argv[2]);rows=[]
for a in sys.argv[3:]:
    n,cols,fr=a.split(':')
    for c in cols.split(','): rows.append([f"{K}{n}-{c}/{int(f):04d}.jpg" for f in fr.split(',')])
inp=[x for r in rows for p in r for x in('-i',p)];N=len(rows[0]);h=int(w*.95)
f=';'.join(f"[{i}:v]scale={w}:-1,crop={w}:{h}:0:(ih-{h})*0.7[c{i}]" for i in range(len(rows)*N))
subprocess.run(['ffmpeg','-y','-loglevel','error',*inp,'-filter_complex',f+';'+''.join(f'[c{i}]' for i in range(len(rows)*N))+f"xstack=inputs={len(rows)*N}:layout="+'|'.join(f"{(i%N)*w}_{i//N*h}" for i in range(len(rows)*N))+'[o]','-map','[o]','-frames:v','1',out],check=True)
