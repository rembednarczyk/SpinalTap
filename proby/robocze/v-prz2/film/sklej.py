import subprocess
T=["przewrót po twardym lądowaniu, z boku, zwykłe tempo","ten sam ruch z boku, 4 razy wolniej","przewrót po twardym lądowaniu, z przodu, zwykłe tempo","ten sam ruch z przodu, 4 razy wolniej","potrącenie w osłonie (auto to klocek), zwykłe tempo","potrącenie w osłonie, 4 razy wolniej"]
i=[];f=[]
lab=lambda t,x,y,s:f"drawtext=text='{t}':x={x}:y={y}:fontsize={s}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6"
for n,t in enumerate(T):
    for w in("przed","po"): i+=["-framerate","30","-i",f"{w}/{[0,1,2,3,5,6][n]}/%04d.jpg"]
    a,b=2*n,2*n+1
    f.append(f"[{a}:v]{lab('dziś','(w-text_w)/2','h-42',26)}[a{n}];[{b}:v]{lab('po','(w-text_w)/2','h-42',26)}[b{n}];[a{n}][b{n}]hstack,pad=1280:720:0:40,drawbox=x=639:y=40:w=2:h=680:color=white@0.6:t=fill,{lab(t.replace(',',chr(92)+','),16,6,22)}[v{n}]")
fc=";".join(f)+";"+"".join(f"[v{n}]" for n in range(6))+"concat=n=6:v=1[o]"
subprocess.run(["ffmpeg","-y","-loglevel","error",*i,"-filter_complex",fc,"-map","[o]","-c:v","libx264","-pix_fmt","yuv420p","-crf","20","-movflags","+faststart","nowy.mp4"],check=True)
