import json,os,re
b='/home/user/SpinalTap/'
for r in ['data/osm/points','data']:
    print(r,os.listdir(b+r)[:60])
