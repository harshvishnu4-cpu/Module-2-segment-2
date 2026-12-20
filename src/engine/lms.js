// Integration adapter. There is no verified LMS contract in this package, so the
// four callbacks are emitted as DOM CustomEvents, forwarded to an optional host
// object (window.WatchOutHost) and posted to a parent frame if embedded.
// Replace the body of emit() with the real LMS contract when it is available.
const log = [];

function emit(name, detail) {
  log.push({ name, detail, at: Date.now() });
  try { window.dispatchEvent(new CustomEvent('watchout:' + name, { detail })); } catch { /* ignore */ }
  try { const host = window.WatchOutHost; if (host && typeof host[name] === 'function') host[name](detail); } catch (e) { console.warn('Host callback failed', e); }
  try { if (window.parent && window.parent !== window) window.parent.postMessage({ source: 'm2s2-watch-out', event: name, detail }, '*'); } catch { /* ignore */ }
}

export const lms = {
  log,
  onScreenComplete: (id, result) => emit('onScreenComplete', { id, result }),
  onVocabularySave: entries => emit('onVocabularySave', { entries }),
  onNotesSave: note => emit('onNotesSave', { note }),
  onSegmentComplete: summary => emit('onSegmentComplete', { summary })
};
