import sys;sys.path.insert(0,'.')
from poly import *
import json,subprocess,os,time,xml.etree.ElementTree as ET
P=allpolys();B=json.load(open('b.json'))
Q=[]
for c,d,b in B:
    o=b['outline'];Q.append(Polygon([(b['x']+o[i],b['z']+o[i+1]) for i in range(0,len(o),2)]).buffer(0))
from shapely.strtree import STRtree
T=STRtree(P);near=set()
for (c,d,b),q in zip(B,Q):
    if b['use'] in('church','civic','historic') or b.get('heritage'): continue
    for i in T.query(q):
        a=P[i].intersection(q).area
        if P[i].area<15000 and a>.4*q.area and a>.3*P[i].area: near.add(int(i))
print('to ask',len(near))
os.makedirs('info',exist_ok=True)
res=json.load(open('info.json')) if os.path.exists('info.json') else {}
U='https://usluga.zabytek.gov.pl/INSPIRE_IMD/service.svc/get?SERVICE=WMS&VERSION=1.3.0&LAYERS=Immovable_Monuments&STYLES=&REQUEST=GetFeatureInfo&QUERY_LAYERS=Immovable_Monuments&INFO_FORMAT=text/xml&FEATURE_COUNT=20&CRS=EPSG:4326&BBOX=%.7f,%.7f,%.7f,%.7f&WIDTH=1000&HEIGHT=1000&I=500&J=500&FORMAT=image/png'
t0=time.time()
for i in sorted(near):
    r=P[i].representative_point();k='%.2f,%.2f'%(r.x,r.y)
    if k in res: continue
    if time.time()-t0>float(sys.argv[1]): print('left');break
    lat=LAT+r.y/R/M;lon=LON+r.x/R/N;h=.0005
    f='info/q.xml'
    c=subprocess.run(['./fetch.sh',f,U%(lat-h,lon-h,lat+h,lon+h)],capture_output=True,text=True).stdout.strip()
    if c!='200': print('stop',c);break
    t=ET.parse(f).getroot()
    res[k]=[{a.get('Name'):a.text for a in l.iter() if a.tag.endswith('Attribute')} for l in t.iter() if l.tag.endswith('Layer')]
    json.dump(res,open('info.json','w'),ensure_ascii=False)
    time.sleep(.2)
print(len(res))
