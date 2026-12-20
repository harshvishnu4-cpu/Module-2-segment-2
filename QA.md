# QA record — Module 2 / Segment 2: Watch Out!

This file lists the tests that were actually run, their results, and what was not tested. Dated 20 December 2026.

## Summary

- **Data validation:** 1,755 checks passed, 0 failed.
- **Browser smoke tests:** 72 checks passed, 0 failed, across six suites, in headless Google Chrome. This is the last complete `npm test` run. The complete run before it had one failure, caused by the test driver and described in section 4.
- **All 49 screens** were played in order from a clean start, without debug mode, to the end state.
- **Not verified by a person:** nobody has listened to the audio or used a real microphone, phone or screen reader. Details under [Not tested](#not-tested).
- **Release blockers remain:** unapproved reading passage, synthetic voices, placeholder art. See the README.

## Environment

| Item | Value |
|---|---|
| Browser | Google Chrome 159.0.8154.113, headless, driven by puppeteer-core |
| OS | macOS 27.2.1 |
| Node.js | 24.21.0 |
| Server | `tools/serve.mjs` on localhost |
| Audio | Muted (`--mute-audio`); files load and play in real time, but were not heard |
| Microphone | Chrome's fake capture device (`--use-fake-device-for-media-stream`), except in the denied and unsupported tests |
| Viewports | 1440 × 900 for functional runs; 1920 × 1080, 1366 × 768, 820 × 1180 and 390 × 844 for layout |

## How to repeat

```bash
npm install          # once, for the browser tests
npm test             # validation, then all six browser suites (about 20 minutes)
```

## 1. Data validation (`npm run validate`)

Result: **1,755 checks passed.**

| Check | Result |
|---|---|
| Exactly 49 unique screen IDs; stage counts 5 / 10 / 10 / 10 / 9 / 5; IDs run 2.x.1 … 2.x.n with no gaps | Pass |
| Every screen record has the contract fields (id, stage, title, type, lo, instruction, visual, audio, assets) | Pass |
| Every screen type has a registered component | Pass |
| Route from 2.1.1 reaches all 49 screens; the six card screens return to the hub; 2.6.5 is the only final screen | Pass |
| Every referenced spoken line exists; every line has text; no unused lines | Pass |
| Warning lines for 2.3, 2.4 and 2.6.4 are flagged as assessment audio (never captioned) | Pass |
| Eight listening rounds: four choices each with unique stable IDs, distinct pictures, neutral alt text, rising ambience level | Pass |
| Eight urgency questions: fixed A / B / C, keys A C A C A C B C, pairs share one scene spec, titles do not say calm or urgent | Pass |
| Six words; six say rounds; six match rounds; three clues; 2.6.2 key A; 2.6.3 three of four; 2.6.4 key A | Pass |
| Seven recording screens in Stage 2.5; 15 s limit on 2.1.4; all limits 15–20 s; trolley trigger 3–6 s | Pass |
| Every scene, background, prop, character, pose, pictogram and icon reference resolves; 32 action cards | Pass |
| Manifest: 115 voice entries match the script text and exist on disk; 8 ambience files; font file; three reference images listed | Pass |
| No remote resource references in `index.html`, `styles.css`, `app.js` | Pass |

The validator also reports, as information: reading R-A3 is 128 words and **not approved**; all three reference images are **missing**.

## 2. Browser smoke tests (`node tools/smoke-test.mjs`)

### linear — full learner run (30 checks, all pass)

Clean storage, no debug mode. The test presses Start and completes every screen the way a learner must: holds Space to walk and releases on the warning, opens the six cards in a non-linear order, records or practises aloud, answers every question, places the three reasons, listens to both comparison clips, and presses Continue on the final screen.

| Check | Result |
|---|---|
| Home shows Stage 1 open and five stages locked | Pass |
| All 49 unique screen IDs visited, in content order (cards in the learner's order: 2.2.6, 2.2.3, 2.2.7, 2.2.2, 2.2.5, 2.2.4) | Pass |
| 49 screens saved complete; six stages complete | Pass |
| Trolley: no trigger while standing still for 2 s | Pass |
| Trolley: warning after 3–6 s of walking (5.14 s in the recorded run) | Pass |
| Trolley: prompt release gives the safe ending with a gap (4.13 m) | Pass |
| Vocabulary card shows its back only after its audio | Pass |
| My Words holds exactly six entries; six words exposed and six spoken | Pass |
| Matching game: no transcript or caption before the answer | Pass |
| Stage 2.3, all 8 rounds: no transcript, caption or replay offered before the first answer | Pass |
| Stage 2.3: answer positions shuffled | Pass |
| Stage 2.4, all 8 questions: no transcript or caption before the first answer | Pass |
| Stage 2.4: each pair starts with identical layer positions and the hazard hidden | Pass |
| My Notes holds the three clues | Pass |
| Tone screens keep the microphone locked until a tone is chosen | Pass |
| Recorded and practise-aloud modes saved as such | Pass |
| Saved state contains no audio data (about 8 KB of JSON) | Pass |
| 2.6.4: answers locked until both clips finished; no transcript first | Pass |
| LMS callbacks: 49 × onScreenComplete, 1 × onVocabularySave, 1 × onNotesSave, 1 × onSegmentComplete | Pass |
| Final screen shows a clear end state; no fabricated Segment 3 | Pass |
| Pressing Continue again does not emit completion again | Pass |
| After reload: home shows 6 of 6 done and Review; finishing again emits nothing | Pass |
| My Words opens six entries with Listen buttons; closing returns to the same screen | Pass |
| No horizontal overflow on any screen at 1440 × 900 | Pass |

### walk — trolley behaviour (12 checks, all pass)

| Check | Result |
|---|---|
| Release before the warning pauses movement and the countdown (1.5 s walk, 2.6 s pause, still no warning) | Pass |
| Warning arrives at 3 s cumulative walking (1.52 s after resuming) | Pass |
| Holding through the warning gives a near miss that stops short: gap 2.41 m, no contact | Pass |
| Near miss is saved as the branch | Pass |
| Pointer hold walks; window blur stops walking | Pass |
| Pointer cancel stops walking | Pass |
| Tap-to-walk toggle starts and stops walking (mouse and emulated touch) | Pass |
| Try again can end safely; the first saved branch is not overwritten | Pass |
| Reload mid-walk returns to a clean, stationary start | Pass |
| Top-down replay (2.1.3) follows the saved branch, near miss and safe | Pass |

### mic — recording (9 checks, all pass)

| Check | Result |
|---|---|
| `getUserMedia` is not called before the microphone button is pressed | Pass |
| Microphone denied: clear message, retry and practise-aloud options | Pass |
| Practise-aloud completes the screen and is saved as `aloud` | Pass |
| MediaRecorder removed: microphone disabled with an explanation; practise-aloud still completes | Pass |
| 2.1.4 recording stops by itself at 15.0 s | Pass |
| Microphone tracks are stopped after recording | Pass |
| Record again → listen → submit | Pass |
| Leaving the screen while recording stops the microphone | Pass |

### gate — autoplay blocked (3 checks, all pass)

Chrome launched with `--autoplay-policy=document-user-activation-required`: the **Enable sound** control appears, the queued narration plays after the click, and the screen completes.

### layout — four viewport sizes (4 checks, all pass)

All 49 screens plus home, in their answered state, at 1920 × 1080, 1366 × 768, 820 × 1180 and 390 × 844. Automated checks per screen: no horizontal scroll, no element past the viewport edge, no squashed columns, no clipped button or transcript text, no button under 40 px.

I also looked at screenshots of these templates: home, first-person corridor, colleague dialogue, card hub, card detail, listen-and-say, matching grid, listening round, listening summary, urgency question, clue cards, tone selector, relay self-check, reading card, reason sort, A / B comparison and the final bridge, at desktop size, and a subset at 390 px and 820 px.

### access — keyboard, support modes, reset (13 checks, all pass)

| Check | Result |
|---|---|
| Tab reaches Start; the focused control has a visible focus indicator | Pass |
| Continue receives focus when a screen completes; Enter advances | Pass |
| Space holds to walk and releases to stop | Pass |
| Picture answer chosen with Enter | Pass |
| Vocabulary card flips with Enter and Space | Pass |
| Menu opens with Enter, closes with Escape, focus returns to the menu button | Pass |
| Transcript-support mode shows the words on request and is saved as supported, not unaided | Pass |
| Captions show narrator lines but never the assessed warning | Pass |
| Start again asks first, then clears progress, words and notes, and keeps settings | Pass |
| Reduced motion: 2.1.1, the trolley activity and an urgency question all complete | Pass |

Reason sort (2.6.3) keyboard and drag behaviour was tested in the Stage 2.6 gate run below.

### runtime (1 check, pass)

No uncaught errors, no console errors, no failed requests and no request to any host other than localhost, across all suites.

## 3. Stage gates during the build

Each stage was driven in the browser before the next was started, then committed. These were one-off scripted runs during the build; they are not part of `npm test`.

| Stage | What was exercised beyond the suites above | Result |
|---|---|---|
| 2.1 | Record → review → play → submit on 2.1.3; practise-aloud on 2.1.4; overhead map for both branches | Pass |
| 2.2 | Forced jump to 2.2.8 before the cards is refused; wrong then right in the matching game keeps the first attempt; round order and card positions survive reload; My Words from the menu | Pass |
| 2.3 | Wrong answer → transcript shown → one replay → "Replay used"; header Listen button does nothing before the first answer; reload mid-round keeps positions, the tried card and the first attempt; review of a finished round | Pass |
| 2.4 | Wrong first answers on 2.4.3, 2.4.5 and 2.4.9: coaching, hazard and transcript revealed, wrong level disabled, retry; clue cards unlock one at a time; My Notes shows three rows and closing it keeps the screen | Pass |
| 2.5 | Wrong tone on 2.5.4 gives "A calm warning is enough here." and marks the right tone; hazard scenes hold before contact while recording; relay self-check saved | Pass |
| 2.6 | Prediction saved and unscored; read-aloud starts and stops; wrong then right on 2.6.2; reason sort by tap, Enter, Space and drag events, fourth card refused, wrong set editable, correct set locked with ticks; wrong then right on 2.6.4 with "Stop / stop" highlighted in both transcripts | Pass |

## 4. Defects found by these tests and fixed

| Found in | Defect | Fix |
|---|---|---|
| Stage 2.2 screenshots | Card detail: the flip card collapsed to nothing | Card sized by CSS; `display: block` on the flip container |
| Stage 2.2 screenshots | Tick icon oversized in the say-the-word strip | CSS specificity corrected |
| Stage 2.3 screenshots | Safe-action picture cropped the figure's feet; figure on the stairs scene cut at the head | Safe scene widened to 16:9; figure scaled |
| Stage 2.6 screenshots | Reading text in a five-line scroll window; sort cards hidden under the feedback sheet; final-scene icons touching the sheet | Passage flows with the page; cards in two columns; scene height reduced |
| access suite | **Space did not walk when focus was on the stage heading** (where focus lands on entering the screen) | Space now walks from anywhere except another control or an open dialog |
| layout review at 390 px | **Listening, matching, intro and comparison screens stayed side by side on phones** and squashed their text | Column ratios moved from inline styles to classes that stack below 900 px; the scan now checks for squashed columns |
| Review | Screen IDs and author labels appeared in the browser tab title | Title now shows the stage name only |
| First complete `npm test` run | The linear suite stopped on the card hub with "Node is either not clickable". The test pressed Continue in the first frame of the feedback sheet's 0.35 s slide-in, while the button was still below the window. Reproduced in 11 of 12 tries. A fault in the test driver, not in the app | The driver now waits until the sheet has finished sliding in. 12 of 12 tries pass, and the complete run was repeated |

## 5. Acceptance tests from the build spec (Section 13)

| Area | Item | Status |
|---|---|---|
| Coverage | 49 unique IDs, ranges and stage counts | Pass (validation) |
| Coverage | Every screen reachable, no dead ends, cards in any order, six speaking and six matching rounds | Pass (linear) |
| Coverage | Eight listening and eight urgency questions playable | Pass (linear) |
| Coverage | Seven Stage 2.5 recording screens, two conversation / reflect recordings, vocabulary rounds | Pass (linear, with a fake microphone) |
| Coverage | Reading tasks and Segment 3 handoff | Pass (linear) |
| Coverage | No learner-facing author notes, answer flags, IDs or debug controls | Pass by inspection; the draft-passage notice is shown on purpose and is a **release blocker** |
| Trolley | Trigger at 3–6 s cumulative, not earlier; pause on release; safe and near-miss endings; no contact | Pass (walk, linear) |
| Trolley | Keyboard, pointer cancel, touch, blur, toggle | Pass (walk); touch is emulated |
| Trolley | Replay and colleague dialogue match the saved branch; reload cannot cause a collision or stuck movement | Pass (walk) |
| Trolley | Hazard animation freezes during speaking and resolves safely | Pass by inspection of 2.5.2–2.5.7 screenshots |
| Learning | Every script, model, option and feedback line faithful to the spec | Checked by me against the spec while writing the content file; **not independently proofread** |
| Learning | Audio start flow when autoplay is blocked; no overlapping voices or stale ambience | Gate: pass. Overlap and ambience: single voice channel by design; **not verified by ear** |
| Learning | 2.3 warning heard before the first response; nothing leaked; only the allowed replay | Pass (linear, Stage 2.3 gate) |
| Learning | Stable IDs; shuffled positions keep correctness | Pass |
| Learning | Pair scenes start identical; urgency emerges from audio and feedback | Pass for layout; the audio contrast itself is synthetic and **not verified by ear** |
| Learning | A / B comparison requires both clips; transcripts after the answer | Pass |
| Learning | Production uses approved recorded voices | **Not met** — all voices are synthetic (release blocker) |
| Recording | Grant, deny, unsupported, 15 s limit, stop, listen, record again, error recovery | Pass (mic); grant uses a fake device |
| Recording | No raw audio uploaded; tracks stop; object URLs released | Pass (no external requests; tracks ended). URL release is in the code but was not measured |
| Recording | Self-practice fallback logged honestly | Pass |
| Recording | Drag, tap and keyboard reason selection; no duplicates; wrong set correctable | Pass (drag by synthetic drag events) |
| State | Refresh resumes; six words; three clues; completion fires once | Pass |
| Layout | 1920 × 1080, 1366 × 768, tablet, narrow mobile | Pass (automated scan plus screenshot review of the listed templates) |
| Access | Keyboard-only, reduced motion, visible focus, transcript-support mode | Pass for the paths listed above; not every screen was driven by keyboard alone |
| Runtime | No console errors, invalid asset paths, broken buttons or network requirement | Pass |

## Not tested

- **Listening by a person.** Audio was muted in every run. Intelligibility of the synthetic voices, the calm / urgent contrast, ambience levels and ducking, volume consistency and the chime have not been heard or judged.
- **A real microphone.** Recording was exercised with Chrome's fake capture device. Real permission prompts, device selection and playback quality were not tested.
- **Other browsers and real devices.** No Safari, Firefox, Edge, iOS or Android run. Phone and tablet results come from viewport emulation in desktop Chrome.
- **Screen readers.** Labels, live regions and focus handling are implemented but were not checked with VoiceOver, NVDA or TalkBack.
- **Speech-synthesis and text fallbacks** for missing audio files. The code path exists; no test removed an audio file to exercise it.
- **Drag and drop with a real mouse or finger.** Tested with synthetic drag events; tap and keyboard placement were tested directly.
- **LMS integration.** The four callbacks were counted in the page; no real LMS received them.
- **Timing against the target durations** (7 / 8 / 14 / 6 / 16 / 7 minutes) and learner testing.
- **Colour contrast measurement.** Colours follow the reference site; ratios were not measured.

## Open items

1. Approve or replace reading passage R-A3 (release blocker).
2. Supply performed voice recordings, especially the Stage 2.4 pairs (release blocker).
3. Supply the three reference images and final artwork (release blocker).
4. Confirm near-miss tuning, the Stage 2.4 replay rule and the recording limits (see README).
5. Editorial review of interface microcopy that is not in the curriculum script.
6. Run the manual checks listed under "Not tested" before any learner sees this.
