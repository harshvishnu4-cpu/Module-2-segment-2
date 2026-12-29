# Finds when each speech sound of a known line is spoken in its recording (offline, with pocketsphinx).
# stdin: [{"id", "file", "text"}]   stdout: {"id": {"dur": ms, "phones": [["AA", startMs, endMs], ...], "words": [startMs, ...]}}   (words: one per spoken word)
# Called by tools/lipsync.mjs. Needs ffmpeg and:  python3 -m pip install pocketsphinx
import json, re, subprocess, sys
from pocketsphinx import Decoder

DIGITS = dict(zip('0123456789', 'zero one two three four five six seven eight nine'.split()))
out = {}
for job in json.load(sys.stdin):
    text = re.sub(r'\d', lambda m: ' ' + DIGITS[m.group()] + ' ', job['text'].lower().replace('’', "'"))
    words = [w.strip("'") for w in re.findall(r"[a-z']+", text) if w.strip("'")]
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', job['file'], '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    align = None
    for pad in (0, 100, 300):                        # ms of silence round the clip: some clips start or end too abruptly without it
        quiet = bytes(pad * 32)
        d = Decoder(samprate=16000, lm=None, loglevel='FATAL')
        unknown = [w for w in words if d.lookup_word(w) is None]
        if unknown: sys.exit(f"{job['id']}: not in the pronunciation dictionary: {', '.join(unknown)}")
        def run():
            d.start_utt(); d.process_raw(quiet + pcm + quiet, full_utt=True); d.end_utt()
        try:
            d.set_align_text(' '.join(words)); run()    # first pass: words
            if d.hyp() is None: continue
            d.set_alignment(); run()                      # second pass: sounds
            dur = len(pcm) // 32
            at = lambda f: min(dur, max(0, f * 10 - pad))
            spoken = [at(w.start) for w in d.get_alignment() if re.match(r"[a-z']", w.name)]
            align = [[p.name, at(p.start), at(p.start + p.duration)] for w in d.get_alignment() for p in w if at(p.start + p.duration) > at(p.start)]
            break
        except RuntimeError: continue
    if align and len(spoken) != len(words): sys.exit(f"{job['id']}: {len(words)} words in the text, {len(spoken)} found in the recording")
    if not align: sys.exit(f"{job['id']}: the recording does not match its text")
    out[job['id']] = {'dur': len(pcm) // 32, 'phones': align, 'words': spoken}
json.dump(out, sys.stdout)
