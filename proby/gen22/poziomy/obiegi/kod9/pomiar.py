import json,struct,sys
import numpy as np
for n in ["ganger"]:
    b=open(f"/home/user/SpinalTap/packages/app/public/models/{n}.vrm","rb").read()
    L=struct.unpack("<I",b[12:16])[0]; g=json.loads(b[20:20+L]); B=b[28+L:]
    N=g["nodes"]; par={c:i for i,x in enumerate(N) for c in x.get("children",[])}
    def loc(i):
        x=N[i]; M=np.eye(4)
        if "matrix" in x: return np.array(x["matrix"]).reshape(4,4).T
        q=x.get("rotation",[0,0,0,1]); X,Y,Z,W=q
        R=np.array([[1-2*(Y*Y+Z*Z),2*(X*Y-Z*W),2*(X*Z+Y*W)],[2*(X*Y+Z*W),1-2*(X*X+Z*Z),2*(Y*Z-X*W)],[2*(X*Z-Y*W),2*(Y*Z+X*W),1-2*(X*X+Y*Y)]])
        M[:3,:3]=R*np.array(x.get("scale",[1,1,1])); M[:3,3]=x.get("translation",[0,0,0]); return M
    def W(i): return (W(par[i]) if i in par else np.eye(4))@loc(i)
    nm={x.get("name"):i for i,x in enumerate(N)}
    P={k:W(nm[k])[:3,3]*1000 for k in nm if k and ("_L_" in k and any(s in k for s in["Arm","Hand","Shoulder","Middle","Index1","Thumb"]))or k=="J_Bip_C_Head"}
    d=lambda a,c: round(float(np.linalg.norm(P[a]-P[c])),1)
    p="J_Bip_L_"
    print(n,"bark-ramie",d(p+"Shoulder",p+"UpperArm"),"ramie",d(p+"UpperArm",p+"LowerArm"),"przedr",d(p+"LowerArm",p+"Hand"),"dlon-sr1",d(p+"Hand",p+"Middle1"),"sr1-2",d(p+"Middle1",p+"Middle2"),"sr2-3",d(p+"Middle2",p+"Middle3"),"glowa y",P["J_Bip_C_Head"][1].round())
    # przekroje
    def acc(i):
        a=g["accessors"][i]
        if "bufferView" not in a: return None
        v=g["bufferViews"][a["bufferView"]]; o=v.get("byteOffset",0)+a.get("byteOffset",0)
        t={5126:"<f4",5123:"<u2",5121:"u1",5125:"<u4"}[a["componentType"]]; k={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[a["type"]]; s=v.get("byteStride",0); sz=np.dtype(t).itemsize*k
        if s and s!=sz: return np.stack([np.frombuffer(B,t,k,o+j*s) for j in range(a["count"])])
        return np.frombuffer(B,t,a["count"]*k,o).reshape(-1,k)
    for m in g["meshes"]:
        if "ody" not in m.get("name",""): continue
        for pr in m["primitives"]:
            mat=g["materials"][pr["material"]]["name"]
            idx=np.unique(acc(pr["indices"])); V=acc(pr["attributes"]["POSITION"])[idx]*1000
            out=[]
            for a,c,ts in((p+"UpperArm",p+"LowerArm",(.15,.35,.6,.9)),(p+"LowerArm",p+"Hand",(.2,.35,.6,.95)),(p+"Hand",p+"Middle1",(.5,))):
                A,C=P[a],P[c]; u=(C-A)/np.linalg.norm(C-A); l=np.linalg.norm(C-A); r=V-A; t=r@u/l; q=r-np.outer(r@u,u); R=np.linalg.norm(q,axis=1)
                for tt in ts:
                    s=(abs(t-tt)<.07)&(R<95)
                    out.append("-" if s.sum()<6 else "%d x%d"%(np.ptp(q[s][:,1]),np.ptp(q[s][:,2])))
            if any(o!="-" for o in out): print("   ",mat,out)
