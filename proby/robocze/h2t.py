import sys,re,html
t=open(sys.argv[1],encoding='utf8',errors='replace').read()
t=re.sub(r'(?is)<(script|style).*?</\1>','',t);t=re.sub(r'(?i)<(br|/p|/div|/li|/h\d|/tr)[^>]*>','\n',t);t=re.sub(r'<[^>]+>','',t);t=html.unescape(t);print(re.sub(r'\n\s*\n+','\n',t))
