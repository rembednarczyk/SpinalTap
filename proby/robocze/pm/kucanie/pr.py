import json,sys,math
R=json.load(open(sys.argv[1]))[sys.argv[2]]['rows'];a,b=map(float,sys.argv[3:5])
for i in range(1,len(R)):
  if a<=R[i][0]<=b: print("%.3f yaw %5.1f"%(R[i][0],R[i][1]*57.3),*["%s but %4.1f kostka %4.1f palce %4.1f"%("LP"[s],R[i][-2+s],*[100*math.hypot(R[i][2+j*3]-R[i-1][2+j*3],R[i][4+j*3]-R[i-1][4+j*3]) for j in (3+s,5+s)]) for s in (0,1)])
