exec(open('/tmp/claude-0/s/999399459739/scratchpad/kur-g2253/a.py').read().split("if __name__")[0])
import subprocess,time,xml.etree.ElementTree as ET
U='https://usluga.zabytek.gov.pl/INSPIRE_IMD/service.svc/get?SERVICE=WMS&VERSION=1.3.0&LAYERS=Immovable_Monuments&STYLES=&REQUEST=GetFeatureInfo&QUERY_LAYERS=Immovable_Monuments&INFO_FORMAT=text/xml&FEATURE_COUNT=20&CRS=EPSG:4326&BBOX=%.7f,%.7f,%.7f,%.7f&WIDTH=1000&HEIGHT=1000&I=500&J=500&FORMAT=image/png'
for i in ['w67504391','w445492783','w1561106314','w1561106313','w66286367','w66335142','w66293296','w436270185','w364587752','w66293276','w66286327','w66293720','w55897040','w66293199','w66293248','w55896999']:
    r=g[i][0].representative_point();lat=LAT+r.y/R/M;lon=LON+r.x/R/N;h=.0005
    x=subprocess.run(['curl','-sS','-m','30','-A','SekiSenshi-topo/1.0',U%(lat-h,lon-h,lat+h,lon+h)],capture_output=True,text=True)
    try: t=ET.fromstring(x.stdout.lstrip('\ufeff'))
    except Exception as e: print(i,'ERR',e,x.stdout[:100],x.stderr[:200]);continue
    ls=[{a.get('Name'):a.text for a in l.iter() if a.tag.endswith('Attribute')} for l in t.iter() if l.tag.endswith('Layer')]
    print(i,[(a.get('INSPIREID','?').split('06_')[-1],re.sub(r'\s+',' ',a.get('LEGALFOUNDATIONDOCUMENT') or '')[:40],a.get('SITENAME')) for a in ls if a and '_UU' not in a.get('INSPIREID','')]);time.sleep(.3)
