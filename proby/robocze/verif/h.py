import sys,re,html
t=open(sys.argv[1],errors='ignore').read()
t=re.sub(r'(?s)<(script|style).*?</\1>','',t);t=re.sub(r'<[^>]+>',' ',t);print(re.sub(r'[ \t]+',' ',re.sub(r'\n\s*\n+','\n',html.unescape(t))))
