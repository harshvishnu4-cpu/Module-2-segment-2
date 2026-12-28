// Progress, attempts, vocabulary, notes and settings. Persisted to localStorage
// after every completed screen/round, vocabulary save, note save and setting change.
// Raw audio is never stored.
const KEY = 'm2s2.watchout.state.v1';

export const defaultState = () => ({
  schemaVersion: 1,
  currentScreenId: '2.1.1',
  completedScreenIds: [],
  stageProgress: {},
  responses: {},          // keyed by stable screenId, then stable roundId
  exposedWordIds: [],
  spokenWordIds: [],
  vocabulary: {},
  notes: {},
  trolleyOutcome: null,   // "safe" | "nearMiss"
  settings: { reducedMotion: false, captions: false, volume: 1, muted: false, transcriptSupport: false, tapToWalk: false, narratorHidden: false },
  segmentCompleted: false,
  completedAt: null
});

function storage() {
  try { const s = window.localStorage; s.getItem(KEY); return s; } catch { return null; }
}

export class Store {
  constructor() {
    this.ls = storage();
    this.listeners = new Set();
    this.state = this.load();
  }
  load() {
    const base = defaultState();
    if (!this.ls) return base;
    try {
      const raw = JSON.parse(this.ls.getItem(KEY) || 'null');
      if (!raw || raw.schemaVersion !== 1) return base;
      return { ...base, ...raw, settings: { ...base.settings, ...(raw.settings || {}) } };
    } catch { return base; }
  }
  save() {
    if (this.ls) { try { this.ls.setItem(KEY, JSON.stringify(this.state)); } catch { /* quota / private mode */ } }
    for (const fn of this.listeners) fn(this.state);
  }
  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  reset() {
    const settings = this.state.settings;
    this.state = { ...defaultState(), settings: { ...settings } };
    this.save();
  }
  setSetting(key, value) { this.state.settings[key] = value; this.save(); }
  isComplete(id) { return this.state.completedScreenIds.includes(id); }
  setCurrent(id) { if (this.state.currentScreenId !== id) { this.state.currentScreenId = id; this.save(); } }
  response(screenId) { return (this.state.responses[screenId] ||= {}); }
  round(screenId, roundId) { const r = this.response(screenId); r.rounds ||= {}; return (r.rounds[roundId] ||= {}); }
  // Merge data into a screen (or round) response and persist.
  saveResponse(screenId, data, roundId = null) {
    const target = roundId ? this.round(screenId, roundId) : this.response(screenId);
    Object.assign(target, data);
    this.save();
    return target;
  }
  // Records an answer attempt. The first attempt is preserved forever.
  recordAttempt(screenId, roundId, choiceId, correct, extra = {}) {
    const t = roundId ? this.round(screenId, roundId) : this.response(screenId);
    t.attempts = (t.attempts || 0) + 1;
    if (t.firstChoiceId === undefined) { t.firstChoiceId = choiceId; t.firstAttemptCorrect = !!correct; }
    t.lastChoiceId = choiceId;
    if (correct) t.completed = true;
    Object.assign(t, extra);
    this.save();
    return t;
  }
  markComplete(id, stageId, stageScreenIds) {
    let changed = false;
    if (!this.isComplete(id)) { this.state.completedScreenIds.push(id); changed = true; }
    if (stageId && stageScreenIds) {
      const done = stageScreenIds.filter(s => this.isComplete(s)).length;
      this.state.stageProgress[stageId] = { done, total: stageScreenIds.length, completed: done === stageScreenIds.length };
    }
    this.save();
    return changed;
  }
  addUnique(listKey, id) {
    const list = this.state[listKey];
    if (!list.includes(id)) { list.push(id); this.save(); return true; }
    return false;
  }
}
