import re,ast,glob
src=open("tools/orkiestracja/refresh-board.py").read()
ns={"re":re}
for n in ast.parse(src).body:
    if isinstance(n,ast.FunctionDef): exec(ast.get_source_segment(src,n),ns)
for a in "0132 0076 0086 0075 0145 0138".split():
    s=ns["adr_stages"](glob.glob(f"docs/adr/{a}*.md")[0],set())
    print(a,len(s),"left",[x["id"] for x in s if x["status"]!="done"],"done",[x["id"] for x in s if x["status"]=="done"])
