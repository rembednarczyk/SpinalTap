import sys,re,html
t=open(sys.argv[1],encoding='utf8',errors='ignore').read()
if '<html' in t[:3000].lower():
  t=re.sub(r'(?s)<(script|style)[^>]*>.*?</\1>',' ',t);t=html.unescape(re.sub(r'<[^>]+>',' ',t))
t=re.sub(r'\s+',' ',t)
for p in sys.argv[2:]:
  for m in list(re.finditer(p,t))[:3]: print('##',p,':',t[max(0,m.start()-250):m.end()+350],'\n')
