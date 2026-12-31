import json,sys
for f in sys.argv[2:]:
    d=json.load(open(f"{sys.argv[1]}/{f}.json"))
    print("=====",f,d.get("werdykt"),"|",d.get("zdanie"),"| etapów",d.get("aktualnych_etapow"))
    for i,u in enumerate(d["uwagi"],1): print(f"-U{i} [{u['rodzaj']}] {u['gdzie']}\n  JEST {u['jest']}\n  POW {u['powinno']}\n  DOW {u['dowod']}")
    if d["pytania"]: print("PYT",json.dumps(d["pytania"],ensure_ascii=False))
    for s in d["sprawdzenie"]: print(" *",s["gdzie"],"=>",s["wynik"],":",s["powod"])
    if d["przeoczone"]: print("PRZEOCZONE",json.dumps(d["przeoczone"],ensure_ascii=False))
