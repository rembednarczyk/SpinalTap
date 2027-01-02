import json,math
from PIL import Image,ImageDraw
R=json.load(open("ref.json"))
order=["forward","forward right","right","backward right","backward","backward left","left","forward left"]
def cam(frm,to,fov=0.6):
    def sub(a,b):return[a[i]-b[i] for i in range(3)]
    def n(a):
        l=math.sqrt(sum(x*x for x in a));return[x/l for x in a]
    def cr(a,b):return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
    f=n(sub(to,frm));r=n(cr([0,1,0],f));u=cr(f,r)
    return lambda p:(lambda d:(sum(d[i]*r[i] for i in range(3))/sum(d[i]*f[i] for i in range(3)),sum(d[i]*u[i] for i in range(3))/sum(d[i]*f[i] for i in range(3))))(sub(p,frm))
# mixamo->babylon-like: x right = -x, up=z, fwd=-y
def conv(p,h):return[-(p[0]-h[0]),p[2],-(p[1]-h[1])]
L=[("Hips","Spine2"),("Spine2","Head"),("Head","HeadTop_End"),("Hips","LeftUpLeg"),("LeftUpLeg","LeftLeg"),("LeftLeg","LeftFoot"),("LeftFoot","LeftToeBase"),("LeftToeBase","LeftToe_End"),("Hips","RightUpLeg"),("RightUpLeg","RightLeg"),("RightLeg","RightFoot"),("RightFoot","RightToeBase"),("RightToeBase","RightToe_End")]
def sheet(names,c,out,travel,step,cols):
    w,hh=130,170
    im=Image.new("RGB",(w*cols,hh*len(names)),(50,55,75));d=ImageDraw.Draw(im)
    for r,n in enumerate(names):
        fr=R[n]["fr"];T=len(fr)-1
        for k in range(cols):
            i=(k*step)%T; f=fr[i]
            h=[fr[0]["Hips"][j]+(fr[-1]["Hips"][j]-fr[0]["Hips"][j])*i/T for j in range(3)] if travel else [0,0,0]
            P={b:c(conv(p,h)) for b,p in f.items()}
            q=lambda b:(k*w+w/2+P[b][0]*310,r*hh+hh/2-P[b][1]*310)
            for a,b in L:
                if a in P and b in P:
                    col=(90,200,255) if "Left" in b else (255,160,70) if "Right" in b else (230,230,230)
                    d.line([q(a),q(b)],fill=col,width=5)
            d.text((k*w+3,r*hh+2),f"{n} {i}",fill=(255,255,0))
    im.save(out)
Q=cam([2.05,1.5,2.2],[0,.6,0]);B=cam([3.05,1.3,0],[0,.6,0])
sheet(order,Q,"ref-q.png",True,3,10);sheet(order,B,"ref-b.png",True,3,10)
sheet(["T90 right","T90 left"],Q,"ref-tq.png",False,3,13);sheet(["T90 right","T90 left"],B,"ref-tb.png",False,3,13)
# foot crossing stats
for n in order:
    fr=R[n]["fr"];T=len(fr)-1;s=[]
    for i,f in enumerate(fr):
        a,b=f["LeftFoot"],f["RightFoot"];s.append((a[0]-b[0],-(a[1]-b[1])))
    print(n,"L-R bok min/max %.2f %.2f"%(min(x for x,_ in s),max(x for x,_ in s)),"przod %.2f %.2f"%(min(y for _,y in s),max(y for _,y in s)))
