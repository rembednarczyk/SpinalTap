import re,sys
for p in sys.argv[1:]:
    s=open(p).read()
    s=re.sub(r"<<<<<<< HEAD\n(.*?)=======\n.*?>>>>>>> origin/main\n",r"\1",s,flags=re.S)
    assert '<<<<' not in s; open(p,'w').write(s)
