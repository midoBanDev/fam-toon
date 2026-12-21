"""Install the optional English voice in the app's private runtime only."""
import os
import subprocess
from pathlib import Path
import urllib.request
import hashlib

root = Path(os.environ.get('FAMTOON_TUTOR_HOME') or Path(os.environ['LOCALAPPDATA']) / 'FamToon/models/tutor-v1')
python = root / 'runtime/Scripts/python.exe'
if not python.exists():
    raise SystemExit('Run python tools/dev/install-tutor.py first.')
subprocess.run([str(python),'-I','-B','-m','pip','install','--disable-pip-version-check','--only-binary=:all:',
                '--no-deps','piper-tts==1.9.2','pathvalidate==3.3.1'],check=True)
subprocess.run([str(python),'-I','-B','-c','from piper_tts import PiperVoice,SynthesisConfig'],check=True)
revision='c6f97394e50f7b497d4c739188a49a0f1b532767'
base=f'https://huggingface.co/rhasspy/piper-voices/resolve/{revision}/en/en_US/ljspeech/medium/'
directory=root/'voice'
directory.mkdir(exist_ok=True)
for suffix,checksum,size in [
    ('.json','141d612cc0a95ed7efc1ca936b845c2364967f2e9217c5dbfcf69fc4d6c65860',4972),
    ('','6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22',63531379),
]:
    name='en_US-ljspeech-medium.onnx'+suffix
    dest=directory/name
    if dest.exists():
        raw=dest.read_bytes()
    else:
        with urllib.request.urlopen(base+name,timeout=100) as res:
            raw=res.read(size+1)
    if len(raw)!=size or hashlib.sha256(raw).hexdigest()!=checksum:
        raise ValueError('Invalid model file '+name)
    if not dest.exists():
        with dest.open('xb') as target:
            target.write(raw)
    print('Verified',name,size)
