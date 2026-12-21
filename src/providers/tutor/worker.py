"""One request per line. Read local model files only. Never write recordings or prompts."""
import base64
import io
import json
import os
from pathlib import Path
import sys

ROOT = Path(os.environ['FAMTOON_TUTOR_HOME'])
speech = model = None

sys.path.insert(0,str(Path(__file__).resolve().parent))

def decode(job):
    import av
    import numpy as np
    raw = base64.b64decode(job['audio'], validate=True)
    if raw[:4] == b'RIFF':
        fmt = 'wav'
    elif raw[:4] == b'\x1aE\xdf\xa3':
        fmt = 'matroska'
    elif raw[:4] == b'OggS':
        fmt = 'ogg'
    elif raw[:4] == b'fLaC':
        fmt = 'flac'
    elif raw[:3] == b'ID3' or raw[:1] == b'\xff':
        fmt = 'mp3'
    elif raw[4:8] == b'ftyp':
        fmt = 'mov'
    else:
        raise ValueError('format')
    with av.open(io.BytesIO(raw),format=fmt,options={'protocol_whitelist':'pipe'}) as container:
        conv=av.AudioResampler(format='s16',layout='mono',rate=16000)
        total=0
        pieces=[]
        for frame in container.decode(audio=0):
            for chunk in conv.resample(frame):
                total+=chunk.samples
                if total > (180 if job.get('source') else 90)*16000:
                    raise ValueError('length')
                pieces.append(chunk.to_ndarray().reshape(-1))
        if total<3200:
            raise ValueError('short')
    return np.concatenate(pieces)

def audio(job):
    import numpy as np
    pcm=decode(job)
    if np.abs(pcm.astype('int32')).max()<120:
        return {'text':'','uncertain':True}
    global speech
    if speech is None:
        from faster_whisper import WhisperModel
        speech=WhisperModel(str(ROOT/'speech'),device='cpu',compute_type='int8',cpu_threads=4,local_files_only=True)
    stream,_=speech.transcribe(pcm.astype('float32')/32768,language=None if job.get('source') else 'en',
                               beam_size=3,condition_on_previous_text=False,word_timestamps=True,vad_filter=True,
                               vad_parameters={'min_silence_duration_ms':650})
    parts=list(stream)
    text=' '.join(p.text.strip() for p in parts)
    weak=[w.word.strip() for p in parts for w in p.words if w.probability<.44 and w.word.strip().isalpha()]
    result={'text':text,'uncertain':not text or any(p.no_speech_prob>.55 or p.avg_logprob< -1.05 for p in parts),
            'weak':weak[:2]}
    if job.get('target'):
        from coach import practice
        reference=decode({'audio':job['reference']}) if job.get('reference') else None
        practice(pcm,reference,job['target'],result)
    return result

def generate(job):
    global model
    from llama_cpp import Llama, LlamaGrammar
    if model is None:
        model=Llama(model_path=str(ROOT/'weights'/'Qwen3-4B-Q4_K_M.gguf'), n_ctx=4096, n_threads=4,
                    n_batch=256, verbose=False, n_gpu_layers=0)
    def clean(s):
        return s.replace('<|','').replace('|>','').replace('/think','')
    chat=('<|im_start|>system\n'+clean(job['system'])+'<|im_end|>\n<|im_start|>user\n'+clean(job['input'])+
          '\n/no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n')
    grammar=LlamaGrammar.from_json_schema(json.dumps(job['schema']),verbose=False)
    out=model(chat,grammar=grammar,max_tokens=360,temperature=.2,stop=['<|im_end|>'])
    return json.loads(out['choices'][0]['text'])

if __name__ == '__main__':
    for line in sys.stdin:
        try:
            job=json.loads(line)
            if 'say' in job:
                from coach import neural_voice
                output=neural_voice(job,ROOT)
            else:
                output=audio(job) if 'audio' in job else generate(job)
            print(json.dumps({'value':output}), flush=True)
        except Exception as exc:
            print(json.dumps({'error':type(exc).__name__}), flush=True)
        finally:
            job=output=line=None
