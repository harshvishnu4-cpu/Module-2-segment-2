// Voice recorder widget.
// idle → permission → recording (timer + Stop) → review (play / record again / use)
// → component feedback + model → compare. A clearly labelled "Practise aloud without
// recording" path is always available; it never pretends a recording was made.
import { Recorder, MIC_MESSAGES, recordingSupport } from '../engine/recording.js';
import { h } from '../engine/dom.js';
import { ICON } from '../art/icons.js';
import { UI } from '../content/segment2.js';

const mmss = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function createRecorder(ctx, { maxSeconds = 15, prompt = 'Tap the microphone and speak.', onSubmit, onStart }) {
  const rec = new Recorder();
  let state = 'idle', attempts = 0, url = null, mode = null, locked = false, compare = null, modelReplays = 0, busy = false;
  const el = h('div', { class: 'rec' });
  ctx.onCleanup(() => rec.dispose());

  const status = text => h('p', { class: 'rec-status', text });
  const btn = (label, icon, onclick, cls = 'ghost', attrs = {}) => h('button', { class: 'btn ' + cls, type: 'button', onclick, html: `${icon || ''}<span>${label}</span>`, ...attrs });
  const aloudLink = () => h('button', { class: 'link-btn', type: 'button', onclick: () => { mode = 'aloud'; set('aloud'); }, text: UI.practiseAloud });

  function set(next, extra = {}) { state = next; render(extra); }

  async function startRecording() {
    if (locked || busy) return;
    ctx.stopVoice();
    if (onStart) onStart();
    set('permission');
    try {
      await rec.start({
        maxMs: maxSeconds * 1000,
        onTick: (ms, max) => { const t = el.querySelector('.rec-timer span'); const b = el.querySelector('.rec-bar i'); if (t) t.textContent = `${mmss(ms)} / ${mmss(max)}`; if (b) b.style.width = Math.min(100, (ms / max) * 100) + '%'; },
        onStop: res => { if (!ctx.alive()) return; if (res.empty) { set('error', { kind: 'busy' }); return; } url = res.url; mode = 'recorded'; set('review'); ctx.announce('Recording stopped. Listen, record again or use this recording.'); }
      });
      if (!ctx.alive()) { rec.dispose(); return; }
      set('recording'); ctx.announce('Recording. Speak now.');
    } catch (e) {
      if (!ctx.alive() || e.kind === 'cancelled') return;
      set('error', { kind: e.kind || 'unsupported' });
    }
  }

  async function submit() {
    if (busy) return;
    attempts++; busy = true;
    const result = { mode, attempts, repeat: attempts > 1 };
    set('working');
    try { if (onSubmit) await onSubmit(result); } finally { busy = false; }
    if (ctx.alive() && state === 'working') set(compare ? 'compare' : 'idle');
  }

  async function playMine() { if (url) { await ctx.guard(ctx.audio.playUrl(url)); } }
  async function playModel() { if (!compare) return; modelReplays++; if (compare.onReplay) compare.onReplay(modelReplays); for (const id of compare.lines) { const r = await ctx.say(id); if (r.cancelled) break; } }

  function render(extra = {}) {
    el.innerHTML = '';
    el.dataset.state = state;
    if (state === 'idle') {
      const unsupported = recordingSupport() !== 'ok';
      el.append(
        h('button', { class: 'rec-mic', type: 'button', 'aria-label': 'Start recording', disabled: locked || unsupported, onclick: startRecording, html: ICON.mic }),
        h('p', { class: 'rec-label', text: unsupported ? 'Recording is not available here.' : locked ? 'Listen first…' : prompt }),
        h('p', { class: 'note', text: `Up to ${maxSeconds} seconds. Your recording stays on this device.` }),
        aloudLink());
      if (locked) el.querySelector('.link-btn').disabled = true;
    } else if (state === 'permission') {
      el.append(h('button', { class: 'rec-mic', type: 'button', disabled: true, 'aria-label': 'Waiting for the microphone', html: ICON.mic }), status('Waiting for the microphone… Choose “Allow” if your browser asks.'));
    } else if (state === 'recording') {
      el.append(
        h('button', { class: 'rec-mic stop', type: 'button', 'aria-label': 'Stop recording', onclick: () => rec.stop(), html: ICON.stop }),
        h('div', { class: 'rec-timer', role: 'timer' }, h('i'), h('span', { text: `0:00 / ${mmss(maxSeconds * 1000)}` })),
        h('div', { class: 'rec-bar' }, h('i')),
        h('p', { class: 'rec-label', text: 'Recording… Tap to stop.' }));
      el.querySelector('.rec-mic').focus({ preventScroll: true });
    } else if (state === 'review') {
      el.append(
        h('p', { class: 'rec-label', text: 'Your recording is ready.' }),
        h('div', { class: 'rec-row' },
          btn('Listen', ICON.play, playMine, 'ghost', { 'data-act': 'play-mine' }),
          btn('Record again', ICON.redo, startRecording, 'ghost', { 'data-act': 'again' }),
          btn('Use this recording', ICON.check, submit, 'primary', { 'data-act': 'submit' })));
      el.querySelector('[data-act="submit"]').focus({ preventScroll: true });
    } else if (state === 'aloud') {
      el.append(
        h('p', { class: 'rec-label', text: 'Say your answer aloud now.' }),
        h('p', { class: 'note', text: 'Nothing is recorded in this mode. You will compare with the example yourself.' }),
        h('div', { class: 'rec-row' },
          btn(UI.saidIt, ICON.check, submit, 'primary', { 'data-act': 'said' }),
          btn('Use the microphone instead', ICON.mic, () => { mode = null; set('idle'); }, 'ghost')));
    } else if (state === 'working') {
      el.append(h('div', { class: 'scene-chip', style: 'position:static' }, h('span', { class: 'bars' }, h('i'), h('i'), h('i'), h('i')), 'Listen…'));
    } else if (state === 'compare') {
      el.append(
        h('div', { class: 'transcript model', html: `<small>${compare.label || 'Example'}</small>${compare.html}` }),
        h('p', { class: 'rec-status', text: mode === 'aloud' ? 'Say it again and compare with the example.' : UI.compare }),
        h('div', { class: 'rec-row' },
          url && mode === 'recorded' ? btn('My recording', ICON.play, playMine, 'ghost', { 'data-act': 'play-mine' }) : null,
          btn('Example', ICON.sound, playModel, 'ghost', { 'data-act': 'play-model' }),
          btn(mode === 'aloud' ? 'Try with the microphone' : 'Record again', ICON.redo, startRecording, 'ghost', { 'data-act': 'again' })));
    } else if (state === 'error') {
      el.append(
        h('p', { class: 'note warn', role: 'alert', text: MIC_MESSAGES[extra.kind] || MIC_MESSAGES.unsupported }),
        h('div', { class: 'rec-row' },
          extra.kind !== 'unsupported' ? btn('Try the microphone again', ICON.mic, startRecording, 'ghost', { 'data-act': 'again' }) : null,
          btn(UI.practiseAloud, ICON.bubble, () => { mode = 'aloud'; set('aloud'); }, 'primary', { 'data-act': 'aloud' })));
    }
  }
  render();

  return {
    el,
    get state() { return state; },
    get attempts() { return attempts; },
    get modelReplays() { return modelReplays; },
    // Disable input while narration / scene animation is running.
    lock(v) { locked = !!v; if (state === 'idle') render(); },
    // Reveal the post-attempt compare panel (model transcript + replay buttons).
    setCompare(c) { compare = c; if (state === 'working' && !busy) set('compare'); },
    reset() { compare = null; url = null; mode = null; attempts = 0; set('idle'); }
  };
}
