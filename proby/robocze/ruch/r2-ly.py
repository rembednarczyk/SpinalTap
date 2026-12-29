import json,sys
d=json.load(open(sys.argv[1]))
n=int(sys.argv[2]) if len(sys.argv)>2 else 12
for m in ("nowe","dzis"):
    a=d[m+"-0"];b=d[f"{m}-{n}"]
    print(m,"t y0 yN ko holds spread")
    for i in range(0,40):
      x=a[i]; y=b[n+i]
      print(i,x[0],y[0],y[0]-x[0],"ko",x[3],y[3],"h",x[4:6],y[4:6],"sp",x[6:8],y[6:8],"L",[y[8+k]-x[8+k] for k in range(3)],"R",[y[11+k]-x[11+k] for k in range(3)])
