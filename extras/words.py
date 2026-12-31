"""Optional local draft. Requires an existing faster-whisper install and complete local CTranslate2 model.
python extras/words.py assets/read.wav models/whisper private/words.json
"""
from pathlib import Path
import os, sys, json
os.environ['HF_HUB_OFFLINE'] = '1'
if len(sys.argv) != 4:
    raise SystemExit('Pass a WAV, existing model folder and a new JSON path')
audio, folder, dest = [Path(x).resolve() for x in sys.argv[1:]]
if not (audio.is_file() and audio.suffix.lower()=='.wav'):
    raise SystemExit('Supply a local .wav')
if not all((folder/name).is_file() for name in ('model.bin','tokenizer.json','config.json')):
    raise SystemExit('Supply a complete local CTranslate2 model including tokenizer')
if dest.exists() or dest.suffix.lower()!='.json':
    raise SystemExit('Choose a new .json file')
from faster_whisper import WhisperModel
m = WhisperModel(str(folder),device='cpu',compute_type='int8',local_files_only=True)
segments, info = m.transcribe(str(audio),word_timestamps=True)
words = [dict(word=w.word.strip(),start=w.start,end=w.end) for seg in segments for w in (seg.words or [])]
if not words:
    raise SystemExit('No words. Check the recording')
dest.parent.mkdir(parents=True,exist_ok=True)
with dest.open('x',encoding='utf-8') as handle:
    json.dump(words,handle,indent=2,ensure_ascii=False,allow_nan=False)
print('Draft only. Review spacing, punctuation, word boundaries and timestamps:',dest)
