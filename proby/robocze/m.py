import json,math
K="/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/"
A,B=[json.load(open(K+f)) for f in("dzis60.json","nowe60.json")]
N="Hips LKn RKn LAn RAn LTo RTo Head".split()
def P(r,n): i=2+N.index(n)*3; return r[i:i+3]
# osiem kierunkow: wysokosc bioder, lot, poslizg stop nisko, wg kierunku
H=[0,45,90,135,180,225,270,315]
for nm,D in(("dzis",A),("nowe",B)):
    R=D["kucki-osiem"]["rows"]
    print(nm)
    px=pz=0;W=[]
    for r in R:
        h=H[min(7,int(r[0]/1.5+1e-6))]*math.pi/180;px+=1.75/60*math.sin(h);pz+=1.75/60*math.cos(h);W.append((px,pz))
    for k in range(8):
        idx=[i for i,r in enumerate(R) if k*1.5+.4<=r[0]<(k+1)*1.5]
        air=[min(R[i][-2],R[i][-1]) for i in idx]
        hip=[P(R[i],"Hips")[1] for i in idx]
        sp={}
        for s,b in(("L",-2),("R",-1)):
            v=[]
            for i in idx[1:]:
                if R[i][b]<.012 and R[i-1][b]<.012:
                    v.append(min(math.hypot(P(R[i],s+j)[0]+W[i][0]-P(R[i-1],s+j)[0]-W[i-1][0],P(R[i],s+j)[2]+W[i][1]-P(R[i-1],s+j)[2]-W[i-1][1]) for j in("An","To"))*6000)
            sp[s]="%2dkl sr %3d max %3d cm/s"%(len(v),sum(v)/max(1,len(v)),max(v or[0]))
        print(H[k],"biodra %.2f-%.2f"%(min(hip),max(hip)),"lot max %.1f cm, %d%% klatek >2cm"%(max(air)*100,100*sum(a>.02 for a in air)/len(air)),sp, "min odst kolan %.2f"%min(math.dist(P(R[i],"LKn"),P(R[i],"RKn")) for i in idx),"kostek %.2f"%min(math.dist(P(R[i],"LAn"),P(R[i],"RAn")) for i in idx))
for t,sel in(("kucki-obrot",(1.7,7.4)),("kucki-obrot-90",(0,1.6)),("kucki-straznik",(4.9,6.5))):
    print(t)
    for nm,D in(("dzis",A),("nowe",B)):
        R=D[t]["rows"];print(nm)
        for i in range(1,len(R)):
            r=R[i]
            if sel[0]<=r[0]<=sel[1] and i%3==0:
                q=R[i-3];d=lambda n:100*math.dist(P(r,n),P(q,n))
                print("%.2f yaw %4d hipY %.2f LKnY %.2f RKnY %.2f butL %4.1f butR %4.1f | na 50ms: "%(r[0],r[1]*57.3,P(r,"Hips")[1],P(r,"LKn")[1],P(r,"RKn")[1],r[-2]*100,r[-1]*100)+" ".join("%s %4.1f"%(n,d(n)) for n in("Hips","LKn","RKn","LAn","RAn")))
