import os,re
r=lambda d:{re.sub(r'-[\w-]{8}\.(js|css)$',r'.\1',f):open(f'{d}/assets/{f}',encoding='utf8').read() for f in os.listdir(d+'/assets') if f.endswith('.js')}
O=os.path.dirname(os.path.abspath(__file__)); a,b=r(O+'/dist-przed'),r(O+'/dist-po')
n=lambda s:re.sub(r'-[\w-]{8}\.js','.js',s)
print(len(a),len(b),a.keys()^b.keys())
for k in a:
    if n(a[k])!=n(b[k]): print('rozny',k,len(a[k]),len(b[k]))
