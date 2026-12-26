import json,glob,subprocess
for f in subprocess.run("grep -rl 66264126 packages tools --include=*.json --include=*.ts --exclude-dir=node_modules --exclude-dir=dist",shell=True,capture_output=True,text=True).stdout.split(): print(f)
