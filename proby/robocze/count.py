import importlib.util,sys
s=importlib.util.spec_from_file_location("b","tools/orkiestracja/refresh-board.py")
src=open("tools/orkiestracja/refresh-board.py").read()
ns={}
import re,os
g=src[src.index("def cells("):]
i=src.index("def adr_stages"); j=src.index("def active_cards")
c=src.index("def cells("); ce=src.index("\ndef ",c+5)
exec(src[:src.index("def active_cards")],ns)
for a in ns["adr_cards"]({},{}) ["a0"]:
    if a["status"]!="done":
        print(a["id"],a["status"],a.get("left"),a["tags"],"|",a["summary"][:140],"\n    ", " ".join(x["id"]+("✓" if x["status"]=="done" else "") for x in a["stages"]))
