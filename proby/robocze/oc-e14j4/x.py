import json
S='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'
f=json.load(open(S+'film.json'));print(list(f));print(json.dumps(f['oczy-ostrze'])[:900]);print(json.dumps(f['przerw-cios2'])[:1500])
