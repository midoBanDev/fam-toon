"""Fetch fixed, verified model files. No lesson data or credentials are needed."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import file_digest
from pathlib import Path
import os
import time
import urllib.request

ROOT = Path(os.environ.get('FAMTOON_TUTOR_HOME') or Path(os.environ['LOCALAPPDATA'])/'FamToon/models/tutor-v1')
FILES = [
  [
    "Systran/faster-whisper-small/resolve/536b0662742c02347bc0e980a01041f333bce120/",
    "config.json",
    "b55496ac7940a7ae47d2c01eab40edfd8701feec1229d9cce3b40014383fb828",
    2370
  ],
  [
    "Systran/faster-whisper-small/resolve/536b0662742c02347bc0e980a01041f333bce120/",
    "vocabulary.txt",
    "34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913",
    459861
  ],
  [
    "Systran/faster-whisper-small/resolve/536b0662742c02347bc0e980a01041f333bce120/",
    "tokenizer.json",
    "fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab",
    2203239
  ],
  [
    "Systran/faster-whisper-small/resolve/536b0662742c02347bc0e980a01041f333bce120/",
    "model.bin",
    "3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671",
    483546902
  ],
  [
    "Qwen/Qwen3-4B-GGUF/resolve/bc640142c66e1fdd12af0bd68f40445458f3869b/",
    "Qwen3-4B-Q4_K_M.gguf",
    "7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5",
    2497280256
  ]
]
def digest(p):
    with p.open('rb') as f:
        return file_digest(f, 'sha256').hexdigest()

def fetch(repo, name, sha, size):
    path = ROOT / ('weights' if name.endswith('.gguf') else 'speech') / name
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_file():
        if digest(path) != sha:
            raise ValueError(f'Unexpected existing file: {path}')
        return
    url = 'https://huggingface.co/' + repo + name + '?download=true'
    step = 8*1024**2
    part = path.with_suffix(path.suffix+'.part')
    def chunk(start):
        end = min(start+step,size)-1
        req = urllib.request.Request(url, headers={'Range':f'bytes={start}-{end}'})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=80) as r:
                    if r.status != 206 and size > step:
                        raise ValueError('Range unavailable')
                    data = r.read(step+1)
                if len(data)!=end-start+1:
                    raise ValueError('Truncated download')
                with part.open('r+b') as out:
                    out.seek(start)
                    out.write(data)
                return
            except (OSError,ValueError):
                if attempt == 3:
                    raise RuntimeError(f'Failed download {name} at {start}') from None
                time.sleep(2+attempt)
    with part.open('wb') as f:
        f.truncate(size)
    with ThreadPoolExecutor(max_workers=6) as pool:
        for i, _ in enumerate(pool.map(chunk, range(0,size,step))):
            if i%20==0:
                print(name,i*8,'MiB')
    if digest(part)!=sha:
        raise ValueError('Digest mismatch: '+name)
    part.rename(path)
    print('Verified',name,sha)

if __name__ == '__main__':
    for item in FILES:
        fetch(*item)
