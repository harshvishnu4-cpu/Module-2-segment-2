// Microphone capture with MediaRecorder. Recordings stay in memory as object URLs,
// are never uploaded or written to localStorage, and are revoked on cleanup.
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];

export function recordingSupport() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'unsupported';
  if (typeof window.MediaRecorder === 'undefined') return 'unsupported';
  return 'ok';
}

export function classifyMicError(err) {
  const n = (err && err.name) || '';
  if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') return 'denied';
  if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return 'absent';
  if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return 'busy';
  return 'unsupported';
}

export const MIC_MESSAGES = {
  denied: 'The microphone is blocked. Allow the microphone in your browser, or practise aloud without recording.',
  absent: 'No microphone was found. Connect one, or practise aloud without recording.',
  busy: 'The microphone is busy in another app. Close it and try again, or practise aloud without recording.',
  unsupported: 'This browser cannot record here. You can practise aloud without recording.'
};

export class Recorder {
  constructor() { this.stream = null; this.rec = null; this.chunks = []; this.url = null; this.timer = null; this.tick = null; this.state = 'idle'; }
  // Call only from a microphone-button click.
  async start({ maxMs = 15000, onTick, onStop } = {}) {
    if (recordingSupport() !== 'ok') { const e = new Error('unsupported'); e.kind = 'unsupported'; throw e; }
    this.cleanupStream(); this.revoke();
    this.state = 'permission';
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (err) { this.state = 'idle'; const e = new Error('mic'); e.kind = classifyMicError(err); throw e; }
    if (this.cancelled) { this.cleanupStream(); this.state = 'idle'; const e = new Error('cancelled'); e.kind = 'cancelled'; throw e; }
    const mime = MIME_CANDIDATES.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } });
    try { this.rec = mime ? new MediaRecorder(this.stream, { mimeType: mime }) : new MediaRecorder(this.stream); }
    catch (err) { this.cleanupStream(); this.state = 'idle'; const e = new Error('unsupported'); e.kind = 'unsupported'; throw e; }
    this.chunks = [];
    this.rec.ondataavailable = ev => { if (ev.data && ev.data.size) this.chunks.push(ev.data); };
    this.rec.onstop = () => {
      clearTimeout(this.timer); clearInterval(this.tick);
      const blob = new Blob(this.chunks, { type: this.rec.mimeType || mime || 'audio/webm' });
      this.cleanupStream();
      this.revoke();
      this.url = blob.size ? URL.createObjectURL(blob) : null;
      this.state = 'review';
      if (onStop) onStop({ url: this.url, ms: Date.now() - this.startedAt, empty: !blob.size });
    };
    this.rec.onerror = () => { this.stop(); };
    this.startedAt = Date.now();
    this.rec.start();
    this.state = 'recording';
    this.tick = setInterval(() => onTick && onTick(Date.now() - this.startedAt, maxMs), 200);
    this.timer = setTimeout(() => this.stop(), maxMs);
  }
  stop() { if (this.rec && this.rec.state !== 'inactive') { try { this.rec.stop(); } catch { /* already stopped */ } } }
  cleanupStream() { if (this.stream) { for (const t of this.stream.getTracks()) t.stop(); this.stream = null; } }
  revoke() { if (this.url) { URL.revokeObjectURL(this.url); this.url = null; } }
  // Stop everything (navigation / unmount).
  dispose() {
    this.cancelled = true;
    clearTimeout(this.timer); clearInterval(this.tick);
    if (this.rec) { this.rec.onstop = null; this.rec.ondataavailable = null; if (this.rec.state !== 'inactive') { try { this.rec.stop(); } catch { /* ignore */ } } }
    this.cleanupStream(); this.revoke(); this.state = 'idle';
  }
}
