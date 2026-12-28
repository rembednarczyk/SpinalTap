import json,sys
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/'
b=json.load(open(P+'fin-n3.json')); b['wspolne']['godzina']=int(sys.argv[2]); b['zdjecia']=[{'kadry':sys.argv[3].split(',')}]
b['kadry']['ramen']={"oko":{"x":309,"y":1.7,"z":-84},"cel":{"x":314.2,"y":6.6,"z":-72},"fov":60}
b['kadry']['pas25']={"oko":{"x":345,"y":1.7,"z":-94},"cel":{"x":331,"y":4.6,"z":-72.5},"fov":45}
json.dump(b,open(P+sys.argv[1]+'.json','w'))
