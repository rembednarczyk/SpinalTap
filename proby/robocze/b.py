import re,glob
src=open("tools/orkiestracja/refresh-board.py",encoding="utf-8").read(); ns={"re":re}
for f in ("plain","cells","adr_stages"): exec(re.search(rf"^def {f}\(.*?(?=\n\n\n|\n\S)",src,re.S|re.M).group(0),ns)
for n in "0143 0142 0062 0068 0084 0087 0094 0104 0111 0114".split():
    r=ns["adr_stages"](glob.glob(f"docs/adr/{n}*")[0],set()); print(n,sum(x["status"]!="done" for x in r),[x["id"]+("*" if x["status"]=="done" else "") for x in r])
