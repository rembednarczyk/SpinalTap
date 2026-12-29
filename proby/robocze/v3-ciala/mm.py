import json,sys,subprocess
V="/tmp/claude-0/s/999399459739/scratchpad/v3-ciala/"; W="/tmp/claude-0/s/999399459739/scratchpad/v3-ciala-po/"
for m in json.load(open(V+"mut.json"))["mutacje"]:
    if m["nazwa"].startswith(sys.argv[1]):
        s=open(W+m["plik"]).read(); assert s.count(m["tekst"])==1; open(W+m["plik"],"w").write(s.replace(m["tekst"],m["zamiana"])); print("ok",m["nazwa"])
