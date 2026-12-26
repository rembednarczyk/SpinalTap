import math
def lab(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];c=[x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in c]
    X=.4124*c[0]+.3576*c[1]+.1805*c[2];Y=.2126*c[0]+.7152*c[1]+.0722*c[2];Z=.0193*c[0]+.1192*c[1]+.9505*c[2]
    f=lambda t:t**(1/3) if t>.008856 else 7.787*t+16/116
    x,y,z=f(X/.95047),f(Y),f(Z/1.08883);return 116*y-16,500*(x-y),200*(y-z)
F={'hebi':'#4fa85c','hebi_rig':'#2f6b3a','tessen':'#2f4a6b','tessen_rig':'#22324a','kagami_kam':'#6b7352','kagami_spod':'#56627a','kaito_rig':'#8d4a26','mori':'#c9c2b0','personel_U5':'#b5652b','ren':'#24343a'}
S={'A kurtka':'#23235a','A koszula':'#e9e6df','A spodnie':'#45434a','A pas':'#f0641e','B golf':'#a3938f','B spodnie':'#4a3630','B szelki':'#15161a','B klamra':'#f0641e','C kurtka':'#b08d3c','C podsz':'#23202a','C spodnie':'#23202a','C zip':'#f0641e'}
for k,v in S.items():
    d=sorted((round(math.dist(lab(v),lab(f)),0),n) for n,f in F.items());print(k,v,'L',round(lab(v)[0]),d[:3])
