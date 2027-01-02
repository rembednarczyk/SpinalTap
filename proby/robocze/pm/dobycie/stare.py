import subprocess,json,os
D='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'; n=[x for x in json.load(open(D+'film.json')) if not x.startswith('przerw')]
for k,x in enumerate(n):
    os.makedirs(D+'kl-przed/'+x,exist_ok=True); subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(k*440/60+.001),'-i',D+'film1.mp4','-frames:v','88','-vf','crop=640:720:0:0','-q:v','2','-start_number','0',D+'kl-przed/'+x+'/%04d.jpg'])
print(len(n),[len(os.listdir(D+'kl-przed/'+x)) for x in n])
