import re
src=open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy/pomiar.py').read().split("    for m in g[\"meshes\"]:")[0]
acc_src="""
def acc(i):
    a=g["accessors"][i]; v=g["bufferViews"][a["bufferView"]]; o=v.get("byteOffset",0)+a.get("byteOffset",0)
    t={5126:"<f4",5123:"<u2",5121:"u1",5125:"<u4"}[a["componentType"]]; k={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[a["type"]]
    return np.frombuffer(B,t,a["count"]*k,o).reshape(-1,k)
"""
exec(src.split("    # przekroje")[0]); exec(acc_src)
p="J_Bip_L_"; S=[]
for m in g["meshes"]:
    if "ody" not in m.get("name",""): continue
    for pr in m["primitives"]:
        mat=g["materials"][pr["material"]]["name"]
        if "Body_00_SKIN" not in mat: continue
        I=acc(pr["indices"]).reshape(-1,3); V=acc(pr["attributes"]["POSITION"])*1000; T=V[I]
        r=np.random.default_rng(1).dirichlet([1,1,1],(24,)); S.append(np.einsum('kj,njc->nkc',r,T).reshape(-1,3)); S.append(V[np.unique(I)])
S=np.concatenate(S)
for a,c,ts in((p+"UpperArm",p+"LowerArm",(0,.1,.2,.3,.45,.6,.75,.9,1)),(p+"LowerArm",p+"Hand",(.05,.15,.3,.45,.6,.75,.85,.95,1))):
    A,C=P[a],P[c]; l=np.linalg.norm(C-A); u=(C-A)/l; r=S-A; x=r@u; q=r-np.outer(x,u)
    e3=np.array([0,1,0])-u*u[1]; e3/=np.linalg.norm(e3); e2=np.cross(e3,u); an=np.degrees(np.arctan2(q@e3,q@e2))%360; R=np.linalg.norm(q,axis=1)
    print(a, "kier. x kosci", u.round(3), "e2", e2.round(2))
    for t in ts:
        s=(abs(x-t*l)<4)&(R<100); o=[]
        for b in range(8):
            k=s&(abs((an-45*b+180)%360-180)<12); o.append("%5.1f"%np.median(R[k]) if k.sum()>1 else "  -  ")
        print("  t=%.2f x=%5.1f  r(0..315 co 45): %s"%(t,t*l," ".join(o)))
