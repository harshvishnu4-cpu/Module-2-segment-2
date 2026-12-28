# Finds when each speech sound of a known line is spoken in its recording (offline, with pocketsphinx).
# stdin: [{"id", "file", "text"}]   stdout: {"id": {"dur": ms, "phones": [["AA", startMs, endMs], ...]}}
# Called by tools/lipsync.mjs. Needs ffmpeg and:  python3 -m pip install pocketsphinx
import json, re, subprocess, sys
from pocketsphinx import Decoder

DIGITS = dict(zip('0123456789', 'zero one two three four five six seven eight nine'.split()))
out = {}
for job in json.load(sys.stdin):
    text = re.sub(r'\d', lambda m: ' ' + DIGITS[m.group()] + ' ', job['text'].lower().replace('’', "'"))
    words = [w.strip("'") for w in re.findall(r"[a-z']+", text) if w.strip("'")]
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', job['file'], '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    d = Decoder(samprate=16000, lm=None, loglevel='FATAL')
    unknown = [w for w in words if d.lookup_word(w) is None]
    if unknown: sys.exit(f"{job['id']}: not in the pronunciation dictionary: {', '.join(unknown)}")
    def run():
        d.start_utt(); d.process_raw(pcm, full_utt=True); d.end_utt()
    d.set_align_text(' '.join(words)); run()        # first pass: words
    if d.hyp() is None: sys.exit(f"{job['id']}: the recording does not match its text")
    d.set_alignment(); run()                          # second pass: sounds
    out[job['id']] = {'dur': len(pcm) // 32, 'phones': [[p.name, p.start * 10, (p.start + p.duration) * 10] for w in d.get_alignment() for p in w]}
json.dump(out, sys.stdout)
