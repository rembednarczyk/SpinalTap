import numpy as np, subprocess, json, sys, os, time, warnings; warnings.filterwarnings('ignore'); os.environ['TRANSFORMERS_VERBOSITY']='error'
import onnxruntime as o
from transformers import ASTFeatureExtractor, AutoTokenizer
from transformers.audio_utils import mel_filter_bank, spectrogram, window_function
D='/tmp/claude-0/s/999399459739/scratchpad/sluch/'; A='/home/user/SpinalTap/.claude/worktrees/piesci/packages/app/public/audio/'
so=o.SessionOptions(); so.intra_op_num_threads=2
S=lambda p:o.InferenceSession(D+p,so)
def load(p,sr):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,stdin=subprocess.DEVNULL).stdout
    x=np.frombuffer(r,np.float32).copy(); return x/max(abs(x).max(),1e-6)*.7
T={'punch':'the sound of a fist punching a body','blade':'the sound of a sword or knife blade slicing','whoosh':'a dull whoosh of air, something swung','pot':'a metal pot or pan being struck','gun':'a gunshot','horn':'a car horn','door':'a car door closing','glass':'glass breaking','rain':'rain falling','engine':'a car engine running','siren':'a siren or alarm','skid':'car tires skidding','foot':'a footstep','reload':'a gun being reloaded','click':'a user interface click or beep','explosion':'an explosion','hammer':'a hammer hitting metal','cloth':'cloth rustling'}
K=[('swing-000','blade'),('swing-001','blade'),('block-000','pot'),('gun-rifle-ak47-near','gun'),('gun-shotgun-nova-near','gun'),('gun-pistol-ppq-mid','gun'),('car-horn-000','horn'),('car-door-close-000','door'),('car-glass-000','glass'),('rain-loop','rain'),('engine-loop-000','engine'),('alarm-siren-000','siren'),('alarm-klaxon-000','siren'),('car-skid-loop','skid'),('step-concrete-000','foot'),('reload-handgun-000','reload'),('ui-select-001','click'),('blast-crunch-003','explosion'),('repair-hammer-000','hammer'),('jump-cloth-000','cloth'),('hit-punch-000','punch'),('crit-punch-000','punch'),('hurt-soft-000','punch')]
N=['impact-melee-000','punch-body-000','punch-body-001','punch-body-002','punch-body-003','punch-guard-000','swing-fist-000','swing-fist-001','swing-fist-002']
MF=mel_filter_bank(513,64,50,14000,48000,norm='slaney',mel_scale='slaney')
def fe(x,**_):
    # 10 s: powtórzone i dopełnione zerami, jak w przygotowaniu danych modelu (repeatpad, rand_trunc)
    n=480000; x=x[:n]; x=np.tile(x,n//len(x)); x=np.pad(x,(0,n-len(x)))
    m=spectrogram(x,window_function(1024,'hann'),frame_length=1024,hop_length=480,power=2.0,mel_filters=MF,log_mel='dB'); return {'input_features':m.T[None,None]}
tk=AutoTokenizer.from_pretrained(D+'clap'); au,tx=S('clap/audio.onnx'),S('clap/text.onnx')
q=tk(list(T.values()),padding=True,return_tensors='np'); t=tx.run(None,{i.name:q[i.name].astype(np.int64) for i in tx.get_inputs()})[0]; t/=np.linalg.norm(t,axis=1,keepdims=True)
def clap(p):
    x=load(p,48000); f=fe(x,sampling_rate=48000,return_tensors='np')['input_features'].astype(np.float32); e=au.run(None,{'input_features':f})[0][0]; e/=np.linalg.norm(e); s=t@e; w=np.exp(100*s-max(100*s)); w/=w.sum(); i=np.argsort(-s)[:3]; return [(list(T)[k],round(float(w[k])*100)) for k in i]
ff=ASTFeatureExtractor.from_pretrained(D+'ast'); m=S('ast/m.onnx'); L=json.load(open(D+'ast/config.json'))['id2label']
def fb(x):
    f=spectrogram(x,ff.window,frame_length=400,hop_length=160,fft_length=512,power=2.0,center=False,preemphasis=0.97,mel_filters=ff.mel_filters,log_mel='log',mel_floor=1.192092955078125e-07,remove_dc_offset=True).T[:1024]
    f=np.pad(f,((0,1024-len(f)),(0,0))); return ((f-ff.mean)/(ff.std*2)).astype(np.float32)[None]
def ast(p):
    v=fb(load(p,16000)); y=1/(1+np.exp(-m.run(None,{'input_values':v})[0][0])); i=np.argsort(-y)[:4]; return ', '.join(f"{L[str(k)]} {y[k]*100:.0f}" for k in i)
REP=False; ok=ok3=0; t0=time.time()
for n,w in K+[(n,None) for n in N]:
    c=clap(A+n+'.ogg'); 
    if w: ok+=c[0][0]==w; ok3+=w in [a for a,_ in c]
    print(f"{n:24} {'' if not w else 'ok ' if c[0][0]==w else 'top3' if w in [a for a,_ in c] else 'NIE'} {c} | {ast(A+n+'.ogg')}")
print(f'CLAP trafne {ok}/{len(K)}, w pierwszej trójce {ok3}/{len(K)}; {(time.time()-t0)/len(K+N):.1f} s na dźwięk')
