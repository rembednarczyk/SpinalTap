import json,sys
a=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/v-tulow/kurtka2-base.json'))['out'];b=json.load(open(sys.argv[1]))['out']
for k in a:
    p,q=a[k],b[k]
    d=[((p[i]-q[i])**2+(p[i+1]-q[i+1])**2+(p[i+2]-q[i+2])**2)**.5*1000 for i in range(0,len(p),3)]
    print(k,'max %.2f mm'%max(d),'>10mm',sum(x>10 for x in d),'/',len(d),'>0.1',sum(x>.1 for x in d))
