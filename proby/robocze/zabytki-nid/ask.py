# building's own interior points for the doubtful
import sys;sys.path.insert(0,'.')
from match import *
import subprocess,time,xml.etree.ElementTree as ET,os
own2=json.load(open('own.json')) if os.path.exists('own.json') else {}
U=open('info2.py').read().split("U='")[1].split("'")[0]
ids=[r['id'] for r,*_ in doubt]+['w66286367','w66335142']
for i in ids:
    if i in own2: continue
    r=geo[i].representative_point();lat=LAT+r.y/R/M;lon=LON+r.x/R/N;h=.0005
    c=subprocess.run(['./fetch.sh','info/q2.xml',U%(lat-h,lon-h,lat+h,lon+h)],capture_output=True,text=True).stdout.strip()
    if c!='200': print('stop',i,c);break
    t=ET.parse('info/q2.xml').getroot()
    own2[i]=[{a.get('Name'):a.text for a in l.iter() if a.tag.endswith('Attribute')} for l in t.iter() if l.tag.endswith('Layer')]
    json.dump(own2,open('own.json','w'),ensure_ascii=False);time.sleep(.2)
print(len(own2))
