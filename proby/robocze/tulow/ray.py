src=open('bark.py').read()
src=src.split("    print('==',f")[0].replace("['seki','mori','kurosawa']","['kurosawa']")
exec(src)
