// Voice recorder widget, laid out like the course's "Your Turn" answer screen:
// one wide picture with an answer bar on its bottom edge (status text, timer, round mic),
// and a row under it: a note on the left, the action buttons on the right.
// idle → permission → recording (timer, mic shows a moving wave) → review (listen / use)
// → component feedback + model → compare. The mic also records again. A clearly labelled
// "Practise aloud without recording" path is always available; it never pretends a
// recording was made.
import { Recorder, MIC_MESSAGES, recordingSupport } from '../engine/recording.js';
import { h } from '../engine/dom.js';
import { ICON } from '../art/icons.js';
import { UI } from '../content/segment2.js';

const mmss = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function createRecorder(ctx, { maxSeconds = 15, prompt = 'Tap the mic and speak.', onSubmit, onStart }) {
  const rec = new Recorder();
  let state = 'idle', attempts = 0, url = null, mode = null, locked = false, compare = null, modelReplays = 0, busy = false;
  // the answer bar (sits on the picture) and the row under the picture
  const text = h('span', { class: 'ans-text', 'aria-live': 'off' });
  const time = h('span', { class: 'ans-time rec-timer', role: 'timer', hidden: true });
  const mic = h('button', { class: 'ans-mic rec-mic', type: 'button', html: `<span class="mic-ico">${ICON.mic}</span><span class="mic-wave" aria-hidden="true">${'<i></i>'.repeat(9)}</span>` });
  const bar = h('div', { class: 'ans-bar' }, text, time, mic);
  const frame = h('div', { class: 'q2-frame' }, bar);          // the caller puts its picture in here, before the bar
  const extra = h('div', { class: 'row-extra' });               // the caller's own controls (tone choice, replay, next)
  const note = h('div', { class: 'row-note' });
  const acts = h('div', { class: 'row-acts' });
  const el = h('div', { class: 'q2-scene rec' }, h('figure', { class: 'q2-pic' }, frame), h('div', { class: 'row-btns' }, extra, note, acts));
  ctx.onCleanup(() => rec.dispose());

  const btn = (label, icon, onclick, cls = 'ghost', attrs = {}) => h('button', { class: 'btn ' + cls, type: 'button', onclick, html: `${icon || ''}<span>${label}</span>`, ...attrs });
  const limitNote = () => h('p', { text: `Up to ${maxSeconds} seconds. Your recording stays on this device.` });
  mic.addEventListener('click', () => { if (state === 'recording') rec.stop(); else startRecording(); });

  function set(next, extra = {}) { state = next; render(extra); }

  async function startRecording() {
    if (locked || busy) return;
    ctx.stopVoice();
    if (onStart) onStart();
    set('permission');
    try {
      await rec.start({
        maxMs: maxSeconds * 1000,
        onTick: (ms, max) => { time.textContent = `${mmss(ms)} / ${mmss(max)}`; },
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
    el.dataset.state = state;
    note.innerHTML = ''; acts.innerHTML = '';
    bar.classList.toggle('on', state === 'recording');
    time.hidden = state !== 'recording';
    const unsupported = recordingSupport() !== 'ok';
    // the mic: record, stop, or record again
    const again = state === 'review' || state === 'compare' || state === 'error' || state === 'aloud';
    mic.disabled = unsupported || state === 'permission' || state === 'working' || (state === 'idle' && locked) || (state === 'error' && extra.kind === 'unsupported');
    const micLabel = state === 'recording' ? 'Stop recording' : again ? 'Record again' : 'Start recording';
    mic.setAttribute('aria-label', micLabel); mic.title = micLabel;
    mic.setAttribute('aria-pressed', String(state === 'recording'));
    if (again && state !== 'aloud') mic.dataset.act = 'again'; else delete mic.dataset.act;
    const say = t => { text.textContent = t; };
    if (state === 'idle') {
      say(unsupported ? 'Recording is not available here.' : locked ? 'Listen first…' : prompt);
      note.append(limitNote());
      acts.append(btn(UI.practiseAloud, '', () => { mode = 'aloud'; set('aloud'); }, 'ghost', { 'data-act': 'aloud-link', disabled: locked }));
    } else if (state === 'permission') {
      say('Waiting for the microphone… Choose “Allow” if your browser asks.');
      note.append(limitNote());
    } else if (state === 'recording') {
      say('Recording… Tap the mic to stop.');
      time.textContent = `0:00 / ${mmss(maxSeconds * 1000)}`;
      note.append(limitNote());
      mic.focus({ preventScroll: true });
    } else if (state === 'review') {
      say('Your recording is ready.');
      note.append(h('p', { text: 'Listen to it, or tap the mic to record again.' }));
      acts.append(btn('Listen', ICON.play, playMine, 'ghost', { 'data-act': 'play-mine' }), btn('Use this recording', '', submit, 'primary', { 'data-act': 'submit' }));
      acts.querySelector('[data-act="submit"]').focus({ preventScroll: true });
    } else if (state === 'aloud') {
      say('Say your answer aloud now.');
      note.append(h('p', { text: 'Nothing is recorded in this mode. You will compare with the example yourself.' }));
      acts.append(btn('Use the microphone instead', '', () => { mode = null; set('idle'); }, 'ghost'), btn(UI.saidIt, '', submit, 'primary', { 'data-act': 'said' }));
    } else if (state === 'working') {
      text.innerHTML = '<span class="bars"><i></i><i></i><i></i><i></i></span>Listen…';
    } else if (state === 'compare') {
      say(mode === 'aloud' ? 'Say it again and compare with the example.' : UI.compare);
      note.append(h('div', { class: 'transcript model', html: `<small>${compare.label || 'Example'}</small>${compare.html}` }));
      acts.append(
        url && mode === 'recorded' ? btn('My recording', ICON.play, playMine, 'ghost', { 'data-act': 'play-mine' }) : null,
        btn('Example', ICON.sound, playModel, 'ghost', { 'data-act': 'play-model' }));
    } else if (state === 'error') {
      say(extra.kind === 'unsupported' ? 'Recording is not available here.' : 'The microphone did not start. Tap the mic to try again.');
      note.append(h('p', { class: 'note warn', role: 'alert', text: MIC_MESSAGES[extra.kind] || MIC_MESSAGES.unsupported }));
      acts.append(btn(UI.practiseAloud, '', () => { mode = 'aloud'; set('aloud'); }, 'primary', { 'data-act': 'aloud' }));
    }
  }
  render();

  return {
    el, frame, extra,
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
