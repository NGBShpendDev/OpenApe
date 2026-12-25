"""Cut studio takes at quiet gaps and align the actual dialogue at 100 Hz."""
import os, json, re, sys, subprocess, wave
from pathlib import Path
import numpy as np
import imageio_ffmpeg
from pocketsphinx import Decoder
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
realign='--realign' in sys.argv
script=json.loads(Path(__file__).with_name('lines.json').read_text())
out=Path('art/court')
out.mkdir(exist_ok=True)
special={'siv':'S AY V','razz':'R AE Z','rootbound':'R UW T B AW N D','mudtopia':'M AH D T OW P IY AH',"mordane's":"M AO R D EY N Z",'kneeling\'s':'N IY L IH NG Z','armor\'s':'AA R M ER Z','shockwave':'SH AA K W EY V','there\'s':'DH EH R Z'}
def words(text):
 return re.findall("[a-z']+",text.lower().replace('’',"'"))
def decoder(**options):
 dec=Decoder(lm=None,samprate=16000,loglevel='ERROR',**options)
 for word in set(w for lines in script.values() for row in lines for w in words(row[-1])):
  if dec.lookup_word(word) is None:
   if word in special:dec.add_word(word,special[word],True)
   else:print('unknown',word)
 return dec
if '--check' in sys.argv:decoder();sys.exit()
def align(raw,text,isolated=False):
 def decode():
  dec.start_utt()
  dec.process_raw(raw,False,True)
  dec.end_utt()
 parts=[]
 for beam in ([1e-70] if isolated else [1e-70,1e-100,1e-45]):
  try:
   dec=decoder(beam=beam,wbeam=beam)
   dec.set_align_text(' '.join(words(text)))
   decode()
   span=[(w.word,w.start_frame,w.end_frame+1) for w in dec.seg() if not w.word.startswith('<')]
   if len(span)!=len(words(text)):continue
   parts=span
   dec.set_alignment()
   decode()
   return [[ph.start,ph.duration,ph.name] for word in dec.get_alignment() for ph in word if ph.name!='SIL']
  except RuntimeError:
   continue
 if isolated:return []
 if not parts:
  raise ValueError("Incomplete transcript alignment for "+text)
 print("Re-aligning individual words",text)
 result=[]
 for word,lo,hi in parts:
  word=word.split('(')[0]
  sub=align(bytes(1600)+raw[lo*320:hi*320]+bytes(1600),word,True)
  if sub:
   cut=[lo]+[lo+a-5 for a,b,p in sub[1:]]+[hi]
   if all(a<b for a,b in zip(cut,cut[1:])):
    result.extend([[a,b-a,v[-1]] for a,b,v in zip(cut,cut[1:],sub)])
    continue
  phones=dec.lookup_word(word).split()
  if len(phones)>1:print('Estimated',word)
  # Reserve a frame for each consonant and give vowels longer holds.
  weights=np.array([2 if p[0] in 'AEIOU' else 1 for p in phones])
  remain=hi-lo-len(phones)
  edges=[lo]+(lo+np.arange(1,len(phones)+1)+np.rint(weights.cumsum()*remain/weights.sum()).astype(int)).tolist()
  result.extend([[a,b-a,p] for a,b,p in zip(edges,edges[1:],phones)])
 return result
def audio_args():
 return [ffmpeg,'-loglevel','error','-f','f32le','-ar','48000','-ac','1','-i','pipe:0']
def build(name,lines):
 if realign:
  for key,_,_,text in lines:
   yield key,text
  return
 takes=Path(os.environ['COURT_VOICES'])
 path=takes/({'hero':'knight','razz':'warrior'}.get(name,name)+'.wav')
 with wave.open(str(path),'rb') as f:
  assert (f.getframerate(),f.getsampwidth())==(48000,2)
  x=np.frombuffer(f.readframes(f.getnframes()),'<i2').reshape(-1,f.getnchannels()).mean(axis=1)/32768
 rms=np.sqrt((x[:len(x)//480*480].reshape(-1,480)**2).mean(axis=1))
 def boundary(t):
  n=round(t*100)
  env=np.convolve(rms,np.ones(17)/17,'same')
  return n-42+np.argmin(env[n-42:n+43]+.00005*np.abs(np.arange(-42,43)))
 edges=[0]+[boundary((a[2]+b[1])/2) for a,b in zip(lines,lines[1:])]+[len(rms)]
 for (key,start,end,text),lo,hi in zip(lines,edges,edges[1:]):
  energy=rms[lo:hi]
  take=x
  if key=='mire2':
   # Keep the low questioning pickup that leads into his answer to Razz.
   with wave.open(str(takes/'hero.wav'),'rb') as f:
    take=np.frombuffer(f.readframes(hi*480),'<i2').reshape(-1,2).mean(axis=1)/32768
   energy=np.sqrt((take.reshape(-1,480)**2).mean(axis=1))
  start,stop=np.where(energy>max(energy.max()*.013,.0006))[0][[0,-1]]
  y=take[480*(lo+max(0,start-12)):480*min(hi,lo+stop+19)].copy()
  # Preserve the dynamics inside each phrase, leaving headroom for the game mix.
  y*=min(.88/np.max(abs(y)),.116/np.percentile(energy,85))
  y[:480]*=np.linspace(0,1,480);y[-960:]*=np.linspace(1,0,960)
  raw=y.astype('<f4').tobytes()
  args=audio_args()
  if name=='hero' and key in ('signal2','shield2','rescue2','rescue4','crown2','home2'):
   args+=['-af','asetrate=31100,aresample=48000,atempo=1.51,equalizer=f=2200:t=q:w=1.3:g=3']
  if name=='razz':
   args+=['-af','asetrate=42800,aresample=48000,atempo=1.11,asplit=2[a][b];[b]adelay=18,highpass=f=260,lowpass=f=3700,tremolo=f=73:d=0.94,volume=0.58[r];[a][r]amix=inputs=2:normalize=0,alimiter=limit=0.94:level=0:latency=1']
  subprocess.run(args+['-y','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','80k',str(out/(key+'.mp3'))],input=raw,check=True)
  yield key,text
def cues():
 for name,lines in script.items():
  for key,text in build(name,lines):
   yield key,analyze(key,text)
def analyze(key,text):
  pcm=subprocess.check_output([ffmpeg,'-loglevel','error','-i',str(out/(key+'.mp3')),'-ar','16000','-f','s16le','-'])
  phones=align(pcm,text)
  assert phones,key
  print(key,len(pcm)//320,phones[0],phones[-1],max(phones,key=lambda p:p[1]),flush=True)
  return dict(text=text,phones=phones)
result=dict(cues())
Path('court-cues.js').write_text('// Generated by blender/court/voices.py\nexport const cues={\n'+''.join(' '+k+':'+json.dumps(v,separators=(',',':'),ensure_ascii=False)+',\n' for k,v in result.items())+'}\n')
