import json
L="/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/"
v=lambda x,y,z:dict(x=x,y=y,z=z)
K={"mural":{"oko":v(333.5,.95,-84.3),"cel":v(324.4,8.4,-72.6),"fov":50},
"ceb304":{"oko":v(304,2.6,-82),"cel":v(283,13,-66),"fov":60},
"ceb320":{"oko":v(320,2.6,-84),"cel":v(283,13,-66),"fov":45},
"koi":{"oko":v(322,1.6,-83),"cel":v(317.5,5.5,-94),"fov":55},
"deptak":{"oko":v(330,1.6,-90),"cel":v(378,5.5,-96),"fov":60},
"zach":{"oko":v(338,2.6,-90),"cel":v(270,3,-84),"fov":60}}
E="look=full,elewacje&crowd=off&traffic=off"
def w(n,par,h,ks):
    json.dump({"wspolne":{"parametry":par,"godzina":h},"kadry":K,"zdjecia":[{"kadry":ks}]},open(L+n,"w"))
w("noc.json","weather=rain&"+E,22,["mural","ceb304","ceb320","koi","deptak"])
w("zwykly.json","weather=rain&crowd=off&traffic=off",22,["koi"])
w("full.json","weather=rain&look=full&crowd=off&traffic=off",22,["koi"])
w("rano.json","weather=clear&"+E,9,["deptak"])
w("poludnie.json","weather=clear&"+E,12,["deptak","zach"])
w("low.json","weather=rain&quality=low&"+E,22,["deptak"])
