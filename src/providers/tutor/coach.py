"""Local practice only. Timing, energy and pitch are examples, never grades."""
import base64
import io
import re
import wave

import numpy as np

speaker = None


def neural_voice(job, root):
    global speaker
    from piper_tts import PiperVoice, SynthesisConfig
    if speaker is None:
        speaker = PiperVoice.load(root / 'voice/en_US-ljspeech-medium.onnx')
    output = io.BytesIO()
    with wave.open(output, 'wb') as target:
        speaker.synthesize_wav(job['say'], target, syn_config=SynthesisConfig(
            length_scale=1.42 if job.get('slow') else 1.04, sentence_silence=0.22, volume=0.85))
    return {'audio':base64.b64encode(output.getvalue()).decode()}


def pitch_ending(pcm):
    # Last voiced 0.38 seconds. Compare the first and last third by pitch ratio.
    values = []
    for end in range(len(pcm), 640, -160):
        frame = pcm[end-640:end].astype(float)
        frame -= frame.mean()
        if np.std(frame) < 160:
            continue
        ac = np.correlate(frame, frame, mode='full')[639:]
        peaks = np.where((ac[35:220] > ac[34:219]) & (ac[35:220] >= ac[36:221]))[0]+35
        if len(peaks):
            best = int(peaks[np.argmax(ac[peaks])])
            if ac[best] > .48*ac[0]:
                values.append(16000/best)
        if len(values) == 38:
            break
    if len(values) < 10:
        return 'unclear'
    n = len(values)//3
    ratio = np.median(values[:n]) / np.median(values[-n:])
    if ratio > 1.92 or ratio < .52:
        return 'unclear'
    return 'up' if ratio>1.12 else 'down' if ratio<.89 else 'flat'


def prominence(scores):
    if not scores or max(scores) <= 0:
        return None
    if len(scores)>1 and max(scores) < 1.09*sorted(scores)[-2]:
        return None
    return int(np.argmax(scores))


def measures(pcm, words):
    from pocketsphinx import Decoder
    decoder = Decoder(lm=None, samprate=16000, loglevel='ERROR')
    # Do not force alignment to an unknown word or invent missing syllables.
    result = {'pitch':pitch_ending(pcm),'stress':None}
    if any(not decoder.lookup_word(w) for w in words):
        return result
    decoder.set_align_text(' '.join(words))
    def run():
        decoder.start_utt()
        decoder.process_raw(pcm.tobytes(),False,True)
        decoder.end_utt()
    run()
    if not decoder.hyp():
        return result
    decoder.set_alignment()
    run()
    # Alignment entries borrow the decoder's iterator. Copy data before advancing.
    alignment=decoder.get_alignment()
    scores=[]
    names=[]
    for part in alignment:
        name=part.name
        if name in ('<sil>','<s>','</s>'):
            continue
        names.append(name.split('(')[0])
        row=[]
        vowels=[]
        for ph in part:
            if ph.name[:1] not in 'AEIOU':
                continue
            vowels.append(ph.name)
            sound=pcm[ph.start*160:(ph.start+ph.duration)*160].astype(float)
            row.append(float(np.std(sound))*min(len(sound)/1200,3)**.4 if len(sound) else 0)
        if len(words)==1:
            if len(row)>1:
                result['stress']=prominence(row)
            result['vowels']=vowels
        else:
            scores.append(max(row,default=0))
    if names != words:
        return {'pitch':result['pitch'],'stress':None}
    if len(words)>1:
        result['stress']=prominence(scores)
    return result


def practice(pcm, reference, text, heard):
    from pocketsphinx import Decoder
    words = re.findall(r"[a-z]+(?:'[a-z]+)?",text.lower().replace('’',"'"))
    if not words:
        return
    single=len(words)==1
    if single:
        decoder=Decoder(lm=None,samprate=16000,loglevel='ERROR')
        phones=decoder.lookup_word(words[0])
        if phones:
            heard['phones']=phones
            if words[0].isalpha():
                decoder.add_keyphrase('practice',words[0])
                decoder.activate_search('practice')
                decoder.start_utt()
                decoder.process_raw(pcm.tobytes(),False,True)
                decoder.end_utt()
                heard['matched']=bool(decoder.hyp() and words[0] in decoder.hyp().hypstr.split())
    normalize=lambda s:re.sub('[^a-z]','',s.lower())
    if reference is None or heard['uncertain'] or heard['weak'] or normalize(heard['text'])!=normalize(text):
        return
    try:
        heard['prosody']={'mine':measures(pcm,words),'example':measures(reference,words),'words':words}
    except (RuntimeError,ValueError,TypeError):
        # A missing alignment is not evidence of a mispronunciation.
        return
