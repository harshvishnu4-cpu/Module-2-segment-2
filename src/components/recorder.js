// Voice recorder widget, laid out like the course's "Your Turn" answer screen:
// one wide picture with an answer bar on its bottom edge (status text, timer, round mic) and,
// just above the bar, a small tip with a short hint and the secondary buttons. Tip and bar are
// stacked in one flex column (.ans-stack), which is the only thing placed on the picture.
// Longer content (the example words, a microphone problem, the caller's own controls) goes in
// a row under the picture, which is only there when it has something in it.
// idle → permission → recording (timer, mic shows a moving wave) → review (listen / use)
// → component feedback + model → compare. The mic also records again. A clearly labelled
// "Practise aloud without recording" path is always available; it never pretends a
// recording was made.
import { Recorder, MIC_MESSAGES, recordingSupport } from '../engine/recording.js';
import { h } from '../engine/dom.js';
import { ICON } from '../art/icons.js';
import { UI } from '../content/segment2.js';

const mmss = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function createRecorder(ctx, { maxSeconds = 15, prompt = 'Tap to speak', card = false, onSubmit, onStart }) {
  const rec = new Recorder();
  let state = 'idle', attempts = 0, url = null, mode = null, locked = false, lockText = '', compare = null, modelReplays = 0, busy = false;
  // the answer bar (sits on the picture) and the row under the picture
  const text = h('span', { class: 'ans-text', 'aria-live': 'off' });
  const time = h('span', { class: 'ans-time rec-timer', role: 'timer', hidden: true });
  // the microphone icon is the designed asset (assets/ui/mic.svg, 25.182 × 34.5646), used as drawn
  const mic = h('button', { class: 'ans-mic rec-mic', type: 'button', html: `<span class="mic-ico"><img src="assets/ui/mic.svg" alt="" width="25.182" height="34.5646" decoding="async"></span><span class="mic-wave" aria-hidden="true">${'<i></i>'.repeat(9)}</span>` });
  const bar = h('div', { class: 'ans-bar' }, text, time, mic);
  const hint = h('p', { class: 'tip-text' });                   // one short line
  const acts = h('div', { class: 'row-acts' });                 // secondary buttons, as small pills
  const tip = h('div', { class: 'ans-tip' }, hint, acts);
  // tip and bar are one column (a flex stack with a gap), so the tip can never sit on the bar or the microphone
  const stack = h('div', { class: 'ans-stack' }, tip, bar);
  const frame = h('div', { class: 'q2-frame' }, stack);        // the caller puts its picture in here, before the stack
  const extra = h('div', { class: 'row-extra' });               // the caller's own controls (tone choice, next word)
  const note = h('div', { class: 'row-note' });
  const el = h('div', { class: 'q2-scene rec' }, h('figure', { class: 'q2-pic' }, frame), h('div', { class: 'row-btns' }, extra, note));
  ctx.onCleanup(() => rec.dispose());

  const btn = (label, icon, onclick, cls = 'ghost', attrs = {}) => h('button', { class: 'btn ' + cls, type: 'button', onclick, html: `${icon || ''}<span>${label}</span>`, ...attrs });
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
    note.innerHTML = ''; acts.innerHTML = ''; hint.textContent = '';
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
    // an empty answer bar says what to do, in grey; the tip above it carries the short hint and the other choices
    text.classList.toggle('ph', state === 'idle' && !unsupported);
    if (state === 'idle') {
      say(unsupported ? 'Recording is not available here.' : locked ? (lockText || 'Listen first…') : prompt);
      // the way to answer without a microphone is a quiet link: under the picture, or in the card under its bar
      (card ? acts : note).append(h('button', { class: 'link-btn quiet', type: 'button', 'data-act': 'aloud-link', disabled: locked, text: UI.practiseAloud, onclick: () => { mode = 'aloud'; set('aloud'); } }));
    } else if (state === 'permission') {
      say('Waiting for the microphone…');
      hint.textContent = 'Choose “Allow” if your browser asks. Your recording stays on this device.';
    } else if (state === 'recording') {
      say('Recording… Tap the mic to stop.');
      time.textContent = `0:00 / ${mmss(maxSeconds * 1000)}`;
      mic.focus({ preventScroll: true });
    } else if (state === 'review') {
      say('Your recording is ready.');
      acts.append(btn('Listen', ICON.play, playMine, 'ghost', { 'data-act': 'play-mine' }), btn('Use this recording', '', submit, 'primary', { 'data-act': 'submit' }));
      acts.querySelector('[data-act="submit"]').focus({ preventScroll: true });
    } else if (state === 'aloud') {
      say('Say your answer aloud now.');
      hint.textContent = 'Nothing is recorded in this mode.';
      acts.append(btn('Use the microphone instead', '', () => { mode = null; set('idle'); }, 'ghost'), btn(UI.saidIt, '', submit, 'primary', { 'data-act': 'said' }));
    } else if (state === 'working') {
      text.innerHTML = '<span class="bars"><i></i><i></i><i></i><i></i></span>Listen…';
    } else if (state === 'compare') {
      say(mode === 'aloud' ? 'Say it again and compare with the example.' : UI.compare);
      // the example's words under the picture; a caller that already shows them beside its own speaker leaves html out
      if (compare.html) note.append(h('div', { class: 'transcript model', html: `${compare.bare ? '' : `<small>${compare.label || 'Example'}</small>`}${compare.html}` }));
      if (url && mode === 'recorded') acts.append(btn('My recording', ICON.play, playMine, 'ghost', { 'data-act': 'play-mine' }));   // (append(null) would print the word "null")
      acts.append(btn('Example', ICON.sound, playModel, 'ghost', { 'data-act': 'play-model' }));
    } else if (state === 'error') {
      say(extra.kind === 'unsupported' ? 'Recording is not available here.' : 'The microphone did not start. Tap the mic to try again.');
      note.append(h('p', { class: 'note warn', role: 'alert', text: MIC_MESSAGES[extra.kind] || MIC_MESSAGES.unsupported }));
      acts.append(btn(UI.practiseAloud, '', () => { mode = 'aloud'; set('aloud'); }, 'primary', { 'data-act': 'aloud' }));
    }
    hint.hidden = !hint.textContent;
    tip.hidden = hint.hidden && !acts.childElementCount;
  }
  render();

  return {
    el, frame, extra, tip, stack,
    get state() { return state; },
    get attempts() { return attempts; },
    get modelReplays() { return modelReplays; },
    // Disable input while narration / scene animation is running.
    lock(v, why = '') { locked = !!v; lockText = why; if (state === 'idle') render(); },   // why: what the learner has to do first
    // Reveal the post-attempt compare panel (model transcript + replay buttons).
    setCompare(c) { compare = c; if (state === 'working' && !busy) set('compare'); },
    reset() { compare = null; url = null; mode = null; attempts = 0; set('idle'); }
  };
}
