"""Prepare a private Windows Python 3.11 runtime and pinned PC models."""
import os
from pathlib import Path
import subprocess
import sys

if sys.version_info[:2] != (3,11) or sys.platform!='win32':
    raise SystemExit('Use Windows 64-bit Python 3.11.')
root=Path(os.environ.get('FAMTOON_TUTOR_HOME') or Path(os.environ['LOCALAPPDATA'])/'FamToon/models/tutor-v1')
runtime=root/'runtime'
python=runtime/'Scripts/python.exe'
if not python.exists():
    subprocess.run([sys.executable,'-m','venv',str(runtime)],check=True)
packages=[
    'faster-whisper==1.2.1', 'pocketsphinx==5.1.1','numpy==1.26.4',
    'https://github.com/abetlen/llama-cpp-python/releases/download/v0.3.19/llama_cpp_python-0.3.19-cp311-cp311-win_amd64.whl#sha256=6ac5093812742a5b7c6836a7507404be6c143b60aa1281644039256abbbfd12a',
]
subprocess.run([str(python),'-m','pip','install','--only-binary=:all:',*packages],check=True)
subprocess.run([sys.executable, str(Path(__file__).with_name('fetch-tutor.py'))], check=True)
subprocess.run([str(python),'-I','-c','import llama_cpp, pocketsphinx, faster_whisper'],check=True)
print('FamToon PC models ready.')
subprocess.run([sys.executable, str(Path(__file__).with_name('install-voice.py'))], check=True)
