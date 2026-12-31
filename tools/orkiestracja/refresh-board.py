#!/usr/bin/env python3
"""Tablica kanban orkiestratora (Artifact, baza `packs` i `meta/board`) liczona z rejestru.

Reguła (decyzje.md, 19.12): tablicę odświeża tylko główna sesja tym skryptem, po scaleniu PR-a
z archiwizacją glitchy (pnpm after-merge --board), po nowych glitchach w rejestrze i najwyżej raz
na rundę pętli. Agenci jej nie piszą. Skrypt liczy paczki z docs/glitches.md, docs/glitches-archiwum.md
i otwartych PR-ów, porównuje z tym, co ostatnio wysłano, i wypisuje zapis zbiorczy
(narzędzie ArtifactData, action "batch") tylko dla paczek, które się zmieniły.
Przeniesiony z gałęzi rejestru (rejestr-1374) do main 19.12; opis: --help.

Paczki: gNN = aktywne glitche o numerach NN*200..NN*200+199, zNN = archiwum w tych samych
przedziałach, pr = otwarte PR-y. Stały podział po numerze sprawia, że archiwizacja zmienia
jedną paczkę g i jedną z, a nie przesuwa wszystkich. a0 = ADR-y z docs/adr/README.md, a1 = ich archiwum,
w0 = prace, które trwają (prace.json), v0 = rzeczy do obejrzenia przez użytkownika (obejrzyj.json).

Kolumny (decyzja użytkownika 31.12): „W toku” ma tylko to, nad czym ktoś teraz pracuje, czyli wpisy z
prace.json i podane w nich glitche i ADR-y. „Weryfikacja” ma PR-y z listy wstrzymanych (kontrola trwa albo
czeka) i rzeczy do obejrzenia. „PR i scalanie” ma resztę otwartych PR-ów. Glitch naprawiony częściowo
i ADR z resztą etapów wracają do „Do zrobienia” z etykietą „częściowo”.
"""
import hashlib, json, os, re, subprocess, sys, time

HELP = """pnpm board: tablica kanban orkiestratora liczona z rejestru (Artifact, ArtifactData batch), reguła 19.12.
Składnia: pnpm board [--registry <worktree rejestru>] [--state <katalog>] plan | confirm | version DOC=N...
          pnpm board praca|obejrzyj <id> ["<tytuł>" "<opis>" [G-NNN | ADR-NNNN[:etap] | https://… | etykieta]...]
Wejście:  docs/glitches.md, docs/glitches-archiwum.md i docs/adr z --registry (domyślnie bieżący katalog), otwarte
          PR-y (pnpm status i gh api, repo z ORKIESTRACJA_REPO albo origin), wstrzymane PR-y (ORKIESTRACJA_WSTRZYMANE
          albo /root/.claude/wstrzymane-pr.txt), stan w --state (albo BOARD_STATE, /root/.claude/tablica: sent.json,
          questions.json, prace.json, obejrzyj.json), poza repo.
Karty:    praca = trwa teraz („W toku”), obejrzyj = czeka na oko użytkownika („Weryfikacja”); ten sam <id>
          podmienia wpis, sam <id> bez tytułu go zdejmuje. PR w „Weryfikacji” to PR z pnpm state --hold.
Wyjście:  plan: pliki paczek w <stan>/out, <stan>/plan.json i na stdout „N zapisów w B batch(ach)” z batchami
          JSON albo „tablica aktualna, nic do zapisu”; confirm po udanym batchu zapisuje wersje i hashe
          w sent.json; version DOC=N poprawia wersję po odrzuceniu.
Kody:     0 gotowe, 2 zły argument."""

STATE = os.environ.get("BOARD_STATE", "/root/.claude/tablica")
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = ""
BUCKET = 200
BATCH_BYTES = 900_000
AREA = {"packages/sim": "symulacja", "packages/engine": "grafika", "tools/osm-import": "mapa",
        "tools/glitch-scan": "skan", "packages/ui": "UI", "packages/app": "aplikacja",
        "packages/narrative": "narracja", "packages/persistence": "zapis", "packages/core": "core"}
EASE = [("docs", 0), ("i18n", 0), ("tools/glitch-scan", 1), ("tools/osm-import", 2.5), ("tools", 1),
        ("packages/ui", 1), ("packages/narrative", 1), ("packages/persistence", 1.5),
        ("packages/app", 1.5), ("packages/core", 2), ("packages/engine", 2), ("packages/sim", 2)]


def blocks(path):
    text = open(path, encoding="utf-8").read()
    for b in re.split(r"\n(?=### G-\d+ )", text):
        m = re.match(r"### (G-(\d+)) (.+)", b)
        if m:
            yield m.group(1), int(m.group(2)), m.group(3).strip(), b


def field(b, name):
    m = re.search(r"^- " + name + r":\s*(.+)$", b, re.M)
    return m.group(1).strip() if m else ""


def area_tags(title, pak):
    p = pak.split()[0].strip("`") if pak else ""
    a = next((v for k, v in AREA.items() if p.startswith(k)), "narzędzia" if p.startswith("tools") else None)
    tags = [a] if a else []
    if "policj" in (title + pak).lower() or "radiow" in title.lower():
        tags.append("policja")
    elif "ruch" in title.lower() or "traffic" in pak:
        tags.append("ruch")
    return p, a, tags


def ease(b, s0, p, a, sev):
    e = next((v for k, v in EASE if p.startswith(k)), 1.5)
    why = []
    for pre, add, w in (("niepotw", 1.5, "niepotwierdzone"), (("odłożone", "później"), 4, "odłożone"),
                        ("zablokowane", 6, "zablokowane")):
        if s0.startswith(pre):
            e += add; why.append(w)
    if field(b, "Poprawka"):
        e -= 1.5; why.append("opisana poprawka")
    elif field(b, "Przyczyna"):
        e -= 1; why.append("znana przyczyna")
    if field(b, "Test przyjęcia"):
        e -= 0.5; why.append("jest test przyjęcia")
    if "NIE PRZYJĘTE" in b:
        e += 1; why.append("nieudana próba")
    if re.search(r"cał|wszystk|miasto|każd", field(b, "Zasięg").lower()):
        e += 1; why.append("szeroki zasięg")
    kl = field(b, "Klucze skanu")
    if kl and len(kl.split(";")) > 5:
        e += 1; why.append("wiele kluczy skanu")
    e += min(len(field(b, "Opis")) / 500, 1.5)
    if sev == "S4":
        e -= 0.3
    why.insert(0, "pakiet " + (a or p or "?"))
    return round(e, 2), ", ".join(why)


def saved(name):
    path = os.path.join(STATE, name + ".json")
    return json.load(open(path, encoding="utf-8")) if os.path.exists(path) else []


def entry(name, args):
    """Adds, replaces or (an id alone) takes off one card of prace.json or obejrzyj.json."""
    ident, rows = args[0], saved(name)
    left = [x for x in rows if x["id"] != ident]
    if len(args) == 1:
        text = "zdjęte" if len(left) < len(rows) else "nie było"
    else:
        e = {"id": ident, "title": args[1], "summary": args[2], "covers": [], "tags": [], "url": "",
             "since": time.strftime("%d.%m %H:%M UTC", time.gmtime())}
        for a in args[3:]:
            if re.fullmatch(r"G-\d+|ADR-\d{4}(:\S+)?", a):
                e["covers"].append(a)
            elif a.startswith("https://"):
                e["url"] = a
            else:
                e["tags"].append(a)
        left.append(e)
        text = "wpisane"
    os.makedirs(STATE, exist_ok=True)
    with open(os.path.join(STATE, name + ".json"), "w", encoding="utf-8") as f:
        json.dump(left, f, ensure_ascii=False, indent=1)
    print(f"{name}: {ident} {text}, razem {len(left)}")


def busy():
    """What the running works cover: the glitches, and the ADRs with the stages they name."""
    out = {}
    for w in saved("prace"):
        for c in w["covers"]:
            key, _, stage = c.partition(":")
            out.setdefault(key, set()).add(stage)
    return out


def own_cards(questions):
    """Running works („W toku”) and what waits for the user's eyes („Weryfikacja”)."""
    out = {}
    for pack, name, kind, status, first in (("w0", "prace", "task", "doing", []),
                                            ("v0", "obejrzyj", "view", "review", ["do obejrzenia"])):
        rows = [{"id": e["id"], "kind": kind, "title": e["title"][:110], "summary": e["summary"],
                 "details": ("Od " if kind == "task" else "Wpisane ") + e["since"], "status": status,
                 "tags": (first + e["tags"] + [c.partition(":")[0] for c in e["covers"]])[:4],
                 "waitingForUser": e["id"] in questions, "question": questions.get(e["id"], ""),
                 **({"url": e["url"]} if e["url"] else {})} for e in saved(name)]
        if rows:
            out[pack] = rows
    return out


def plain(md):
    """Markdown of a table cell as plain text."""
    return re.sub(r"\s+", " ", re.sub(r"\*\*|`", "", re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", md))).strip()


def cells(line):
    return [plain(c.replace("\\|", "/")) for c in re.split(r"(?<!\\)\|", line.strip())[1:-1]]


def adr_stages(path, active):
    """The last „Etapy” table of an ADR: what is left, a row whose stage or scope says „zrobione” is done."""
    text = open(path, encoding="utf-8").read()
    parts = re.findall(r"^#{2,4} (?:\d+\. )?Etapy(?:, które zostały)?[^\n]*\n(.*?)(?=^#{1,4} |\Z)", text, re.M | re.S)
    table = re.search(r"(?:^\|[^\n]*\n?)+", parts[-1] if parts else "", re.M)
    rows = [cells(x) for x in table.group(0).strip().split("\n")] if table else []
    if len(rows) < 3 or "Etap" not in rows[0]:
        return []
    at = rows[0].index("Etap")
    scope = next((i for i, h in enumerate(rows[0]) if h.startswith("Zakres")), at)
    out = []
    for r in rows[2:]:
        if len(r) <= max(at, scope):
            continue
        done = re.search(r"\bzrobione\b", r[at] + " " + r[scope][:60], re.I)
        ident = re.sub(r"\s*\(.*", "", r[at]) if scope != at else r[at].split(" ")[0]
        status = "done" if done else "doing" if ident in active else "todo"
        out.append({"id": ident, "title": r[scope][:120], "status": status})
    return out


def adr_cards(work, in_pr):
    out = {}
    if os.path.exists("docs/adr/README.md"):
        for line in open("docs/adr/README.md", encoding="utf-8"):
            m = re.match(r"\| \[(\d{4})\]\(([^)]+)\) \|", line)
            if not m:
                continue
            gid, path = "ADR-" + m.group(1), "docs/adr/" + m.group(2)
            _, what, state = cells(line)
            title = open(path, encoding="utf-8").readline().partition(": ")[2].strip()
            stages = adr_stages(path, work.get(gid, set()))
            left = sum(x["status"] != "done" for x in stages)
            closed = state.startswith("Wdrożony") or (state.startswith("Reguła") and ";" not in state and not left)
            status = "done" if closed else "doing" if gid in work or gid in in_pr else "todo"
            tags = [t for t, on in (("reguła", state.startswith("Reguła")), ("wstrzymane", "wstrzyman" in state),
                                    ("nie zaczęte", "nic w kodzie" in state)) if on]
            if status != "done" and "nie zaczęte" not in tags:
                tags.append("częściowo")
            card = {"id": gid, "kind": "adr", "title": title[:110], "summary": state, "details": what[:700],
                    "status": status, "tags": tags, "stages": stages, "waitingForUser": False, "question": ""}
            if status == "done":
                card["progress"] = 100
            elif left:
                card["left"] = left
            out.setdefault("a0", []).append(card)
    if os.path.exists("docs/adr/archiwum/README.md"):
        for line in open("docs/adr/archiwum/README.md", encoding="utf-8"):
            m = re.match(r"\| \[(\d{4})\]", line)
            if m:
                row = cells(line)
                out.setdefault("a1", []).append({
                    "id": "ADR-" + m.group(1), "kind": "adr", "title": row[1][:110], "summary": "Archiwum: " + row[-1][:200],
                    "details": "", "status": "done", "tags": ["archiwum"], "progress": 100, "waitingForUser": False, "question": ""})
    return out


def active_cards(questions, in_pr, work, held):
    out = {}
    for gid, num, title, b in blocks("docs/glitches.md"):
        st = field(b, "Status"); s0 = st.lower()
        if s0.startswith("duplikat"):
            continue
        status = "doing" if gid in work else "pr" if s0.startswith("w pr") else "todo"
        # Numer PR-a: z otwartych PR-ów (tytuł), inaczej z „w PR #NNNN” w statusie.
        pr = in_pr.get(gid)
        if not pr and status == "pr":
            m = re.search(r"#(\d{4})", st)
            pr = m.group(1) if m else None
        if pr:
            status = "review" if pr in held else "pr"
        m = re.search(r"S[1-4]", field(b, "Ważność") or st); sev = m.group(0) if m else ""
        pak = field(b, "Pakiet właściciela")
        p, a, at = area_tags(title, pak)
        tags = ([f"PR #{pr}"] if pr else []) + ([sev] if sev else []) + [k for k in ("częściowo", "później", "odłożone", "zablokowane") if s0.startswith(k)]
        if status == "todo" and s0.startswith("w naprawie"):
            tags.append("zaczęte")
        tags += at
        det = " ".join(x for x in [("Zasięg: " + field(b, "Zasięg")) if field(b, "Zasięg") else "",
                                   ("Pakiet: " + pak) if pak else ""] if x)
        e, why = ease(b, s0, p, a, sev)
        card = {
            "id": gid, "kind": "glitch", "title": title[:110],
            "summary": (f"W PR #{pr}. " if pr else "") + "Status w rejestrze: " + st[:200],
            "details": det[:700], "status": status, "tags": tags[:4],
            "waitingForUser": gid in questions, "question": questions.get(gid, ""),
            "effort": e, "effortWhy": why}
        if status in ("pr", "review"):
            card["progress"] = 85
        if pr:
            card["url"] = f"https://github.com/{repo()}/pull/{pr}"
        out.setdefault(f"g{num // BUCKET:02d}", []).append(card)
    return out


def archive_cards():
    out = {}
    for gid, num, title, b in blocks("docs/glitches-archiwum.md"):
        st = field(b, "Status"); s0 = st.lower()
        if s0.startswith("duplikat"):
            continue
        rej = s0.startswith(("odrzuc", "niepotwierdz", "nie")) and not s0.startswith("naprawi")
        m = re.search(r"S[1-4]", field(b, "Ważność") or st)
        pak = field(b, "Pakiet właściciela")
        _, _, at = area_tags(title, pak)
        tags = ["odrzucone" if rej else "naprawione"] + ([m.group(0)] if m else []) + at
        det = " ".join(x for x in [field(b, "Opis") or field(b, "Dowód"), ("Pakiet: " + pak) if pak else ""] if x)
        out.setdefault(f"z{num // BUCKET:02d}", []).append({
            "id": gid, "kind": "glitch", "title": title[:110],
            "summary": "Archiwum: " + st.split("; wcześniej")[0][:160], "details": det[:500],
            "status": "done", "tags": tags[:4], "progress": 100, "waitingForUser": False, "question": ""})
    return out


def repo():
    """Owner/name of the GitHub repository: ORKIESTRACJA_REPO or the origin of the registry worktree."""
    global REPO
    if not REPO:
        REPO = os.environ.get("ORKIESTRACJA_REPO", "")
    if not REPO:
        url = subprocess.run(["git", "remote", "get-url", "origin"], capture_output=True, text=True).stdout.strip()
        m = re.search(r"github\.com[:/]([^/]+)/([^/]+?)(\.git)?$", url)
        if not m:
            sys.exit(f"board: nie rozpoznaję repo GitHuba z origin ({url}); podaj ORKIESTRACJA_REPO=właściciel/repo")
        REPO = f"{m.group(1)}/{m.group(2)}"
    return REPO


def held_prs():
    """PR → why it waits, from the list `pnpm state --hold` keeps."""
    path = os.environ.get("ORKIESTRACJA_WSTRZYMANE", "/root/.claude/wstrzymane-pr.txt")
    if not os.path.exists(path):
        return {}
    rows = [x.strip().split("|") for x in open(path, encoding="utf-8") if "|" in x]
    return {r[0].strip(" #"): r[1] for r in rows}


def pr_cards(held):
    rows = subprocess.run(["bash", os.path.join(HERE, "status.sh")], capture_output=True, text=True,
                          timeout=180).stdout
    titles = {}
    raw = subprocess.run(["timeout", "60", "gh", "api", f"repos/{repo()}/pulls?state=open&per_page=100",
                          "--jq", '.[] | "\\(.number)\\t\\(.title)"'], capture_output=True, text=True).stdout
    for line in raw.splitlines():
        n, _, t = line.partition("\t")
        titles[n] = t
    cards, in_pr = [], {}
    for line in rows.splitlines():
        m = re.match(r"\|\s*#(\d{4})\s*\|\s*([^|]+?)\s*\|\s*(\w+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|", line)
        if not m:
            continue
        n, branch, sha, ci, merge = m.groups()
        title = titles.get(n, branch)
        ids = re.findall(r"G-\d+|ADR-\d+", title)
        body = subprocess.run(["timeout", "60", "gh", "api", f"repos/{repo()}/pulls/{n}", "--jq", ".body"],
                              capture_output=True, text=True).stdout
        for g in dict.fromkeys(ids + re.findall(r"G-\d+", body.split("\n## ")[0] if body else "")):
            in_pr.setdefault(g, n)
        red = ci.upper().startswith("CZERWONE")
        green = ci.startswith("zielone")
        prog = 95 if green and "clean" in merge else 75 if red else 85
        tags = (["CI czerwone"] if red else ["CI zielone"] if green else ["CI w toku"]) + ids[:3]
        if n in held:
            tags.insert(0, "kontrola")
        cards.append({"id": f"PR-{n}", "kind": "pr", "title": title[:110],
                      "summary": f"Otwarty pull request #{n}" + (f". Czeka: {held[n]}" if n in held else ""),
                      "details": f"{branch} @ {sha}; CI: {ci}; scalanie: {merge}", "status": "review" if n in held else "pr",
                      "tags": tags[:4], "progress": prog, "waitingForUser": False, "question": "",
                      "url": f"https://github.com/{repo()}/pull/{n}"})
    return {"pr": cards}, in_pr


def digest(obj):
    return hashlib.sha256(json.dumps(obj, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


def load_state():
    path = os.path.join(STATE, "sent.json")
    return json.load(open(path)) if os.path.exists(path) else {}


def save_state(st):
    os.makedirs(STATE, exist_ok=True)
    json.dump(st, open(os.path.join(STATE, "sent.json"), "w"), indent=1, sort_keys=True)


def plan():
    qpath = os.path.join(STATE, "questions.json")
    questions = json.load(open(qpath)) if os.path.exists(qpath) else {}
    docs = {}
    held, work = held_prs(), busy()
    prs, in_pr = pr_cards(held)
    for part in (active_cards(questions, in_pr, work, held), archive_cards(), adr_cards(work, in_pr), own_cards(questions), prs):
        for k, v in part.items():
            docs[k] = {"items": v}
    st = load_state()
    out = os.path.join(STATE, "out"); os.makedirs(out, exist_ok=True)
    writes, changed = [], {}
    for doc, body in sorted(docs.items()):
        h = digest(body)
        prev = st.get("packs/" + doc, {})
        if prev.get("hash") == h:
            continue
        f = os.path.join(out, doc + ".json")
        json.dump(body, open(f, "w"), ensure_ascii=False)
        w = {"op": "set", "collection": "packs", "doc_id": doc, "file_path": f}
        if prev.get("version"):
            w["if_version"] = prev["version"]
        writes.append(w); changed["packs/" + doc] = h
    managed = re.compile(r"packs/(g|z)\d\d$|packs/(a|w|v)\d$|packs/pr$")
    for key, prev in st.items():
        doc = key.split("/", 1)[1]
        if managed.match(key) and doc not in docs and prev.get("version"):
            writes.append({"op": "delete", "collection": "packs", "doc_id": doc, "if_version": prev["version"]})
            changed[key] = None
    if writes:
        meta = {"updated": time.strftime("%d.%m %H:%M UTC", time.gmtime()),
                "note": "liczone z rejestru skryptem refresh-board.py"}
        f = os.path.join(out, "meta-board.json"); json.dump(meta, open(f, "w"), ensure_ascii=False)
        w = {"op": "set", "collection": "meta", "doc_id": "board", "file_path": f}
        if st.get("meta/board", {}).get("version"):
            w["if_version"] = st["meta/board"]["version"]
        writes.append(w); changed["meta/board"] = digest(meta)
    batches, cur, size = [], [], 0
    for w in writes:
        n = os.path.getsize(w["file_path"]) if "file_path" in w else 100
        if cur and (size + n > BATCH_BYTES or len(cur) == 50):
            batches.append(cur); cur, size = [], 0
        cur.append(w); size += n
    if cur:
        batches.append(cur)
    json.dump({"changed": changed, "batches": batches}, open(os.path.join(STATE, "plan.json"), "w"), indent=1)
    if not writes:
        print("tablica aktualna, nic do zapisu")
        return
    print(f"{len(writes)} zapisów w {len(batches)} batch(ach); po każdym udanym: confirm")
    for i, b in enumerate(batches):
        print(f"--- batch {i + 1}"); print(json.dumps(b, ensure_ascii=False))


def confirm():
    p = json.load(open(os.path.join(STATE, "plan.json")))
    st = load_state()
    for key, h in p["changed"].items():
        if h is None:
            st.pop(key, None)
        else:
            st[key] = {"hash": h, "version": st.get(key, {}).get("version", 0) + 1}
    save_state(st)
    os.remove(os.path.join(STATE, "plan.json"))
    print("zapisano", len(p["changed"]), "dokumentów")


def set_versions(args):
    st = load_state()
    for a in args:
        k, v = a.split("=")
        k = k if "/" in k else "packs/" + k
        st.setdefault(k, {})["version"] = int(v)
        st[k].pop("hash", None) if v == "0" else None
    save_state(st)
    print("wersje:", ", ".join(args))


def main(argv):
    global STATE
    args = list(argv)
    while args and args[0].startswith("-"):
        a = args.pop(0)
        if a in ("-h", "--help"):
            print(HELP)
            return 0
        if a in ("--registry", "--state") and args:
            v = args.pop(0)
            if a == "--registry":
                os.chdir(v)
            else:
                STATE = os.path.abspath(v)
            continue
        print(f"board: nieznana opcja {a} (pnpm board --help)", file=sys.stderr)
        return 2
    cmd = args[0] if args else "plan"
    if cmd == "plan":
        plan()
    elif cmd == "confirm":
        confirm()
    elif cmd in ("praca", "obejrzyj") and len(args) != 3 and len(args) > 1:
        entry("prace" if cmd == "praca" else cmd, args[1:])
    elif cmd == "version" and args[1:] and all("=" in a for a in args[1:]):
        set_versions(args[1:])
    else:
        print(f"board: nieznane polecenie {' '.join(args)} (pnpm board --help)", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
