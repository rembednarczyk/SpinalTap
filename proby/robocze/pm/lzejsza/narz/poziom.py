import sys
p=sys.argv[1]; s=open(p).read()
def sub(s,a,b):
    assert a in s,a; return s.replace(a,b)
s=sub(s,"float depthAt(vec2 uv) { return texture2D(depthSampler, uv).r; }","float depthAt(vec2 uv) { return textureLod(depthSampler, uv, 0.0).r; }")
s=sub(s,"decodeNormal(texture2D(normalSampler, uv))","decodeNormal(textureLod(normalSampler, uv, 0.0))")
s=s.replace("return texture2D(colorSampler, (floor","return textureLod(colorSampler, (floor").replace("* texel).a","* texel, 0.0).a") if False else s
open(p,'w').write(s)
