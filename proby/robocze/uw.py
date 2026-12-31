import json,sys
S="/tmp/claude-0/s/999399459739/scratchpad/adr-uwagi/"
for n in sys.argv[1:]:
    d=json.load(open(S+n+".json"))
    print("=====",n,d.get("aktualnych_etapow"),d.get("zdanie") if isinstance(d,dict) else "")
    pass
    for u in d["uwagi"]:
        print("-",u["rodzaj"],"|",u["gdzie"],"| JEST:",u["jest"],"| MA:",u["powinno"],"| DOW:",u["dowod"][:250])
    for k in d:
        if k not in("uwagi","adr","werdykt","zdanie","aktualnych_etapow"): print("*",k,json.dumps(d[k],ensure_ascii=False))
