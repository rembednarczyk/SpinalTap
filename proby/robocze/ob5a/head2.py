import numpy as np
exec(open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ob5a/head.py").read().split("for lab")[0])
B=O
def sub(a,b):
  e=[]
  for d in range(-16,17):
    x=a[20:-20];y=b[20+d:b.shape[0]-20+d];e.append(np.abs(x-y)[30:190].mean())
  return int(np.argmin(e))-16
for lab,D in (("dzis",B.replace("/fr/","/fd/")),("nowe",B)):
  fs=[top(D+"%04d.png"%(i+1)) for i in range(360,720)]
  s=np.array([sub(a,b) for a,b in zip(fs,fs[1:])])
  for k,h in enumerate((0,45,90,135,180,225,270,315)):
    w=s[k*45+8:k*45+44];c=np.cumsum(w);print(lab,h,"max |px/kl| %d, max zmiana predkosci %d, zakres %d"%(abs(w).max(),abs(np.diff(w)).max(),np.ptp(c)),list(map(int,w)))
