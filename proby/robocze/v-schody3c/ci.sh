gh api "repos/rembednarczyk/spinaltap/commits/fe6fd1d5159d8bdd49c8aeb7632a94545c6c71ed/check-runs?per_page=100" --jq '.check_runs[]|[.name,.status,.conclusion]|@tsv'
