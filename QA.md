# QA record — Module 2 / Segment 2: Watch Out!

This file lists the tests that were actually run, their results, and what was not tested. Dated 23 December 2026.

## Summary

- **This record is for the build with the supplied illustration set, the three.js walking game with its 3D endings, the six supplied word icons, the microphone bar from the Figma component, and the layout matched to the course's Module 1 / Segment 1 build** (larger stage name and instruction bar, plain answer cards, the hint and other choices in a tip on the picture above the answer bar, replay button on the picture, white information bar, one floating menu button). Every result below comes from the complete `npm test` run made on 23 December 2026 after that layout change, unless a line says otherwise.
- **Data validation:** 1,783 checks passed, 0 failed.
- **Browser smoke tests:** 81 checks passed, 0 failed, across six suites, in headless Google Chrome with WebGL available.
- **All 49 screens** were played in order from a clean start, without debug mode, to the end state.
- **Not verified by a person:** nobody has listened to the audio or used a real microphone, phone or screen reader. Details under [Not tested](#not-tested).
- **Release blockers remain:** unapproved reading passage, synthetic voices, artwork that is partly placeholder and not signed off. See the README.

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
npm test             # validation, then all six browser suites (about 15–20 minutes)
```

## 1. Data validation (`npm run validate`)

Result: **1,783 checks passed.**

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
| Every supplied picture a scene names exists on disk; every camera crop lies inside the picture; the three walking-game layers exist | Pass |
| Every Stage 2.4 scene with an outcome frame opens on its neutral start frame | Pass |
| 3D walking game: both colleague cut-outs (pushing, thumbs up) and the supplied hands-and-box picture exist; three.js is bundled in `vendor/three/` with its licence; `walk3d.js` has no remote reference | Pass |
| Word icons: each of the six supplied pictures exists and is the picture its card shows | Pass |
| Microphone: the icon exported from the Figma component exists and is the one the recorder draws | Pass |
| Manifest: 115 voice entries match the script text and exist on disk; 8 ambience files; font file; three reference images listed | Pass |
| No remote resource references in `index.html`, `styles.css`, `app.js` | Pass |

The validator also reports, as information: reading R-A3 is 128 words and **not approved**; all three reference images are **missing**; 48 scene specs use supplied pictures and 24 action cards are still drawn in code.

## 2. Browser smoke tests (`node tools/smoke-test.mjs`)

### linear — full learner run (31 checks, all pass)

Clean storage, no debug mode. The test presses Start and completes every screen the way a learner must: holds Space to walk and releases on the warning, opens the six cards in a non-linear order, records or practises aloud, answers every question, places the three reasons, listens to both comparison clips, and presses Continue on the final screen.

| Check | Result |
|---|---|
| Home shows Stage 1 open and five stages locked | Pass |
| All 49 unique screen IDs visited, in content order (cards in the learner's order: 2.2.6, 2.2.3, 2.2.7, 2.2.2, 2.2.5, 2.2.4) | Pass |
| 49 screens saved complete; six stages complete | Pass |
| Trolley: no trigger while standing still for 2 s | Pass |
| Trolley: warning after 3–6 s of walking (3.82 s in the recorded run) | Pass |
| Trolley: prompt release gives the safe ending with a gap (4.13 m) | Pass |
| Vocabulary hub: all six cards show a supplied word picture, six different files, and each loads at 512 px | Pass |
| Vocabulary card shows its back only after its audio | Pass |
| My Words holds exactly six entries; six words exposed and six spoken | Pass |
| Matching game: no transcript or caption before the answer | Pass |
| Stage 2.3, all 8 rounds: no transcript, caption or replay offered before the first answer | Pass |
| Stage 2.3: answer positions shuffled | Pass |
| Stage 2.4, all 8 questions: no transcript or caption before the first answer | Pass |
| Stage 2.4: both questions of each pair open on the same start picture and camera view, and no outcome picture is visible before the answer | Pass |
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

### walk — trolley behaviour and the 3D view (20 checks, all pass)

| Check | Result |
|---|---|
| 3D view starts: the page reports the three.js renderer and the WebGL canvas holds a varied picture (326 distinct colours in a 160 × 90 sample) | Pass |
| 3D view: after 1.5 s of walking the camera is 1.87 m down the corridor; the trolley is hidden before the warning | Pass |
| Release before the warning pauses movement and the countdown (1.5 s walk, 2.6 s pause, still no warning) | Pass |
| Warning arrives at 3 s cumulative walking (1.52 s after resuming) | Pass |
| Holding through the warning gives a near miss that stops short: gap 2.41 m, no contact | Pass |
| 3D view: during the warning the trolley is visible, moves out of the side passage (2.88 m → 1.55 m from the centre line in 0.4 s) and stays ahead of the camera (3.55 m) | Pass |
| Near miss is saved as the branch | Pass |
| 3D view: the near-miss ending stays in the scene: no flat ending picture is shown, and the trolley is still ahead of the camera and not touching (2.55 m apart) | Pass |
| 3D view: the supplied hands-and-box picture is drawn inside the scene | Pass |
| 3D view: Try again puts the camera back at the start and hides the trolley | Pass |
| Pointer hold walks; window blur stops walking | Pass |
| Pointer cancel stops walking | Pass |
| Tap-to-walk toggle starts and stops walking (mouse and emulated touch) | Pass |
| Try again can end safely; the first saved branch is not overwritten | Pass |
| 3D view: the safe ending stays in the scene and the colleague changes to the thumbs-up pose | Pass |
| Reload mid-walk returns to a clean, stationary start | Pass |
| Top-down replay (2.1.3) follows the saved branch, near miss and safe | Pass |
| Fallback (`?walk=2d`): the flat illustrated view runs the same activity to a safe ending, with no WebGL canvas | Pass |

### mic — recording (9 checks, all pass)

These checks now drive the answer bar: the round microphone button on the picture starts and stops a recording, and the small buttons in the tip above the bar play it back, submit it or switch to practise-aloud.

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

All 49 screens plus home, in their answered state, at 1920 × 1080, 1366 × 768, 820 × 1180 and 390 × 844. Automated checks per screen: no horizontal scroll, no element past the viewport edge, no squashed columns, no clipped button or transcript text, no button under 40 px. The clipped-text check also covers the answer bar, the tip above it and the note under the picture.

Screenshot review after the layout was matched to the Module 1 / Segment 1 build (23 December 2026), looked at by me, not by a designer:

- **The reference itself:** its home page and all 21 of its parts at 1440 × 900, plus its wrong-answer, right-answer, recording and "skipped" feedback states. Sizes, colours and spacing were read from the live page by script at 1440 × 900 only.
- **1440 × 900:** home page (one stage done) and the menu; 2.1.3, 2.2.8, 2.4.2 and 2.5.2 before answering; 2.6.2 answered, with the feedback bar. Microphone states with the fake microphone: tone choice, recording, recording ready and compare on 2.5.4; compare on 2.1.3; recording ready and compare on 2.2.8; practise-aloud on 2.5.2.
- **1920 × 1080:** 2.2.8, 2.4.2 and 2.5.4 before answering. **1366 × 768:** 2.1.3 and 2.5.4 before answering; 2.2.8 and 2.6.3 answered.
- **820 × 1180:** 2.5.4 before answering (after the tip was moved under the picture). **390 × 844:** 2.1.3 and 2.4.2 before answering, after the phone fixes; 2.2.8 before them.
- **Fit to the window, by script:** all 49 screens in their answered state at 1366 × 768. None scrolls; 2.6.2 is drawn at 96 % and 2.6.3 at 92 %, every other screen at full size. This sweep was made before the last small changes (bar wording on tone screens, tablet and phone rules, the replay label's width) and was not repeated after them.
- Not looked at after this change: the other screens at each size, the microphone error state, the relay self-check on 2.5.6, reduced motion, tablet and phone views of the answered states, and the home page at any size other than 1440 × 900.

Screenshot review after the type sizes were corrected (23 December 2026, before the layout pass above), looked at by me:

- **1920 × 1080:** 2.2.1, 2.2.2, 2.4.2, 2.4.10, 2.5.1 (with the example words in the speech bubble), 2.5.4, 2.6.1, 2.6.3.
- **1440 × 900:** 2.2.1, 2.2.9, 2.3.4, 2.4.10, 2.5.1 (with the bubble words), 2.5.4, 2.6.1, 2.6.4.
- **390 × 844:** 2.2.1, 2.2.2, 2.4.2, 2.4.10, 2.5.1 (with the bubble words), 2.6.3. Those six phone screenshots, apart from 2.5.1, were taken before the phone sizes of the card labels and the feedback text were reduced; the result of that last change was not looked at.
- Not looked at after this change: 1366 × 768, 820 × 1180, and the other screens at each size.

Stress run after this change: every screen was opened six times (twice each at 1920 × 1080, 1440 × 900 and 1366 × 768; 294 page loads) with no page crash.

Screenshot review of the microphone bar from the Figma component (23 December 2026), compared by eye with the Figma render, looked at by me:

- **1440 × 900** (fake microphone): empty, recording and recording-ready on 2.5.4; empty on 2.1.3; empty on the say card of 2.2.8.
- **1920 × 1080:** 2.5.2 empty (microphone disabled while the scene plays). **1366 × 768:** 2.2.8 empty.
- **820 × 1180 and 390 × 844:** 2.5.2 and 2.2.8 empty; 2.1.3 at 820 × 1180.

Not looked at with the new bar: the compare, practise-aloud and error states, and the other recording screens (2.1.4, 2.5.3, 2.5.5 – 2.5.8), which use the same component. The automated suites exercised those states without a visual check.

Screenshot review after the layout was matched to the reference site (22 December 2026), looked at by me, not by a designer:

- **1440 × 900:** 2.1.1, 2.1.2, 2.1.3, 2.1.5, 2.2.1, 2.2.2, 2.2.8, 2.2.9, 2.2.10, 2.3.1, 2.3.2, 2.3.10, 2.4.1, 2.4.2, 2.4.8, 2.4.10, 2.5.1, 2.5.2, 2.5.9 and 2.6.1 – 2.6.5.
- **Microphone states at 1440 × 900** (fake microphone): tone choice, ready, recording, recording ready and compare on 2.5.4; recording and compare on 2.1.3; recording ready on 2.2.8; practise-aloud on 2.5.2.
- **1366 × 768:** 2.1.2, 2.2.1, 2.2.8, 2.3.4, 2.3.10, 2.4.10, 2.5.4, 2.6.1 (before and after reading), 2.6.2, 2.6.3, 2.6.4.
- **1920 × 1080:** 2.1.2, 2.2.8, 2.3.4, 2.4.2, 2.5.4, 2.6.1, 2.6.3.
- **820 × 1180 and 390 × 844:** 2.1.2, 2.1.3, 2.2.8, 2.4.2, 2.5.4, 2.6.1, each before answering.
- **Side by side with the reference** at 1440 × 900 and 1920 × 1080: its picture-and-options screen, reading card, sign gallery and microphone screen against ours.

Fit to the window, measured by script on all 49 screens in their answered state at 1366 × 768 during this work: every screen fitted without the stage scrolling. That sweep was made before the last changes to the reading screens and was not repeated on all 49 afterwards; the reading screens were re-measured at all three desktop sizes (drawn at 88 – 100 % at 1366 × 768, 97 – 109 % at 1440 × 900 and 126 – 150 % at 1920 × 1080, never scrolling).

Not looked at after this change: the other screens at each size, the microphone error state, reduced motion, and any screen with a long wrong-answer feedback line.

Screenshot review of the 3D walking game (2.1.2), made before the layout change, looked at by me: ready, walking, the trolley appearing, the safe ending (trolley rolled out, colleague with his thumb up, box lowered) and the near-miss ending (trolley braking close in front) at 1440 × 900; the safe ending at 390 × 844 (2× pixel density), 820 × 1180 and 1920 × 1080; and the flat fallback with its supplied ending picture at 1440 × 900.

Screenshot review of the word icons, looked at by me: card hub (2.2.1), say round (2.2.8), summary (2.2.10) and My Words at 1440 × 900; hub and say round at 820 × 1180; hub, say round and summary at 390 × 844. The code-drawn fallback icons were reviewed on the same screens before the supplied pictures were wired in; the fallback path is not covered by an automated test.

Screenshot review after the artwork swap, made before the 3D walking game was added (looked at by me, not by a designer). The 2.1.2 entries in this list refer to the flat version:

- **1440 × 900, before answering:** 2.1.1, 2.1.2 (ready, walking, warning, both endings), 2.1.3 (both branches), 2.1.4, 2.1.5, 2.2.1, 2.2.2, 2.2.3, 2.2.9, 2.2.10, 2.3.3, 2.3.4, 2.3.7, 2.3.8, 2.3.9, 2.4.1, 2.4.2, 2.4.8, 2.4.9, 2.5.1 (three moments), 2.5.2, 2.5.3, 2.5.4, 2.5.6, 2.5.8, 2.5.9, 2.6.1, 2.6.2, 2.6.3, 2.6.4, 2.6.5.
- **1440 × 900, answered state:** 2.1.1, 2.2.4 – 2.2.7, 2.3.5, 2.3.6, 2.4.2 – 2.4.7, 2.4.9, 2.4.10, 2.5.1, 2.5.5, 2.5.7, 2.5.8, 2.6.4.
- **390 × 844 and 820 × 1180:** 2.1.2, 2.1.3, 2.2.3, 2.3.3, 2.4.2, 2.5.1, 2.6.1, 2.6.5.
- **Reduced motion:** 2.1.2 walking, warning and safe ending; 2.4.3.

Not looked at after the swap: the other screens at desktop size, and most screens at phone and tablet size (the automated scan above covers all of them for overflow and clipping only).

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
| Reduced motion: 2.1.1, the trolley activity (on the still 2D view, no 3D canvas) and an urgency question all complete | Pass |

Reason sort (2.6.3) keyboard and drag behaviour was tested in the Stage 2.6 gate run below.

### runtime (1 check, pass)

No uncaught errors, no console errors, no failed requests and no request to any host other than localhost, across all suites.

## 3. Stage gates during the build

Each stage was driven in the browser before the next was started, then committed. These were one-off scripted runs during the build, **made with the earlier code-drawn art and not repeated after the artwork swap**; they are not part of `npm test`. The behaviour they cover does not depend on the pictures, but the rows that mention a revealed hazard or a held scene were only seen with the old art.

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
| Module 1 / Segment 1 layout pass, 820 × 1180 screenshot | The tip above the answer bar wrapped to two lines and covered the lower half of the picture; the stage name was cut off with "…" | On tablets and phones the tip sits under the picture; the stage name is smaller there and takes two lines on a phone |
| Module 1 / Segment 1 layout pass, 390 × 844 screenshots | The replay label ran past the picture's edge; answers wrapped to two lines at the larger option size | The label wraps inside the picture; answers use the smaller text size on phones |
| Module 1 / Segment 1 layout pass, 1440 × 900 screenshot | On tone screens the empty bar still said "Listen first…" after the narration had ended | The bar says "Choose your tone first" until a tone is picked |
| Module 1 / Segment 1 layout pass, capture script | One screenshot run did not exit after saving its pictures (my capture script, not the app); I stopped it and the repeat finished normally. Cause not found | None |
| Stage 2.2 screenshots | Card detail: the flip card collapsed to nothing | Card sized by CSS; `display: block` on the flip container |
| Stage 2.2 screenshots | Tick icon oversized in the say-the-word strip | CSS specificity corrected |
| Stage 2.3 screenshots | Safe-action picture cropped the figure's feet; figure on the stairs scene cut at the head | Safe scene widened to 16:9; figure scaled |
| Screenshots after the artwork swap | Speaking scenes 2.5.2, 2.5.3 and 2.5.4 pushed in far enough to cut off the character's head | Push-in reduced so the whole figure and the hazard stay in view |
| Screenshots after the artwork swap | Boat picture on 2.6.1 cropped to a strip that cut through the "Mayday" bubble | Panel now shows the whole picture at 16:9 |
| Walking-game layers | First cut-outs carried pieces of wall with the hands and trolley, and left an orange smear where the hands were painted out | Cut-out rules tightened in `tools/import-art.mjs`; a few rough pixels remain along the left hand |
| 3D walking game, first render | Field of view too wide, lamp glows piling up into a white blob at the far end, dull walls, trees filling the windows | Narrower lens, glow on the nearest lamps only, brighter light, outside view repainted with more sky |
| 3D walking game, probe of the simulation | **After a safe stop the trolley never finished rolling out**: the settle animation divided seconds by milliseconds, so it advanced about 0.1 % of the way. The fault was already in the flat version, hidden by the cross-fade to the ending picture | Units corrected; the trolley now reaches its stopping place in 0.9 s in both views |
| 3D endings, screenshots | The held box covered the trolley and the colleague once the camera turned towards them | The hands picture is drawn smaller and lower, and is lowered further during both endings; the turn is gentler |
| 3D endings, colleague cut-out | The automatic thumbs-up cut-out kept a patch of shaded wall behind his head; the first fixes then removed part of his shirt and detached his arm | Background removal limited to the region behind the head; the trolley handle below his hand is redrawn. Rough edges remain (see the README) |
| Word icons at 390 px | The green "explored" tick sat on top of the card picture | Smaller tick, moved into the card corner, on phone-width cards |
| Layout match, 1440 × 900 | Reading screen 2.6.1 was shrunk to about 62 % to fit the picture and the passage in one card, so the text was too small to read | The picture moved beside the question; the passage card holds only the text and is drawn at full size |
| Layout match, 1366 × 768 | On 2.6.1 the button under the question was cut off at the bottom of its card | The picture gives up height first, so the question, text box and button stay in view |
| Layout match, 1366 × 768 | Say round 2.2.8: the hint, picture, word and speaker button did not fit above the answer bar and overlapped it | On desktop the picture sits beside the word, so the card is shallower |
| Layout match | Walking game 2.1.2: the picture was small because the status line and keyboard hint each took a row under it | Status line placed on the picture; controls and keyboard hint in one row |
| Layout match | Reading questions 2.6.2 and 2.6.3 capped the passage card at a fixed height and left the rest of the stage empty | The passage card can use the full stage height |
| Layout match | The page was 10 px taller than the window on every screen (a collapsed margin), so a desktop window could scroll slightly | Fixed on the page body |
| Layout match, 1920 × 1080 | Tone screens: the privacy note under the picture was squeezed into three short lines | The note keeps a minimum width; the practise-aloud button drops to a second line when there is no room |
| Reported by the reviewer, confirmed at 1920 × 1080 | **Text too big and uneven.** Inside the stage, text was enlarged twice on larger windows (by window width and by the fit-to-window zoom): the title was 52 px, the instruction 44 px and button text 36 px at 1920 × 1080, next to a 24 px placeholder. About 20 sizes were also set outside the type scale | Text in the stage is enlarged once (title about 35 px, instruction 30 px, body 24 px at 1920 × 1080); every size on a screen now comes from the nine-step scale; text in a drawn speech bubble follows the size of its picture |
| Type fix, 390 × 844 | On phones the vocabulary card labels (“WATCH OUT / LOOK OUT”) broke over four lines and the feedback text took three lines | Smaller card labels and feedback text on phone widths |
| Type fix, screenshots | One screenshot run stopped with “LifecycleWatcher disposed” while opening a screen; the same run passed when repeated | **Cause not found.** A stress run of 294 page loads showed no crash. Together with the earlier “Target closed” this may be a fault in headless Chrome or in my screenshot script, but that is a guess |
| Microphone bar, 1440 × 900 | With the instruction moved under the picture, the note on the tone screens wrapped to three lines and the picture changed size between states | Instruction and time limit are one paragraph (two lines at most at that size) |
| Microphone bar, 820 × 1180 | On tablets the picture was narrower than its frame, so the answer bar hung over empty space at both sides | The picture always fills its frame on recording screens |
| First complete `npm test` run after the layout match (79 passed, 2 failed) | At 1366 × 768 the **Read aloud** button on 2.6.2 and 2.6.3 was 37 px tall, because those screens are drawn at 88 % to fit | Buttons keep a height of at least 40 px on screen when a screen is drawn smaller. The layout suite then passed at all four sizes, and the complete run was repeated |
| Same run | The walk suite stopped at its last check (the flat fallback view) with "Target closed": the browser tab had closed. The 19 checks before it had passed | **Cause not found.** The walk suite passed when run again on its own, and the repeated complete run passed. It may be a fault in headless Chrome after many 3D views in one tab, but that is a guess and was not investigated further |
| Test driver | The Stage 2.4 pair check read a code-drawn hazard layer that no longer exists | The check now compares the visible picture and camera view of each pair |
| Stage 2.6 screenshots | Reading text in a five-line scroll window; sort cards hidden under the feedback sheet; final-scene icons touching the sheet | Passage flows with the page; cards in two columns; scene height reduced |
| access suite | **Space did not walk when focus was on the stage heading** (where focus lands on entering the screen) | Space now walks from anywhere except another control or an open dialog |
| layout review at 390 px | **Listening, matching, intro and comparison screens stayed side by side on phones** and squashed their text | Column ratios moved from inline styles to classes that stack below 900 px; the scan now checks for squashed columns |
| Review | Screen IDs and author labels appeared in the browser tab title | Title now shows the stage name only |
| First complete `npm test` run (before the artwork swap) | The linear suite stopped on the card hub with "Node is either not clickable". The test pressed Continue in the first frame of the feedback sheet's 0.35 s slide-in, while the button was still below the window. Reproduced in 11 of 12 tries. A fault in the test driver, not in the app | The driver now waits until the sheet has finished sliding in. 12 of 12 tries pass, and the complete run was repeated |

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
| Trolley | Hazard animation freezes during speaking and resolves safely | Supplied pictures are still frames that stop before contact; none shows an injury. Seen in screenshots of 2.5.1 – 2.5.8 |
| Learning | Every script, model, option and feedback line faithful to the spec | Checked by me against the spec while writing the content file; **not independently proofread** |
| Learning | Audio start flow when autoplay is blocked; no overlapping voices or stale ambience | Gate: pass. Overlap and ambience: single voice channel by design; **not verified by ear** |
| Learning | 2.3 warning heard before the first response; nothing leaked; only the allowed replay | Pass (linear, Stage 2.3 gate) |
| Learning | Stable IDs; shuffled positions keep correctness | Pass |
| Learning | Pair scenes start identical; urgency emerges from audio and feedback | Pass for the pictures (linear suite and screenshots); the audio contrast itself is synthetic and **not verified by ear** |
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
- **The microphone bar against the Figma file by a designer.** I compared screenshots with the Figma render by eye. The design shows only the empty state; the recording, ready and disabled looks, the grey bar on the white say card, were my choices and have not been confirmed. Since then the placeholder wording has changed from the Figma text (“Your audio…”) to the reference site's style (“Tap to speak”); that is also my choice between two sources that disagree.
- **The reference's phone and tablet layouts.** The Module 1 / Segment 1 build was captured and measured at 1440 × 900 only. Our narrow-screen rules (tip under the picture, smaller answers) are my own choices, not copies of it.
- **Placeholder contrast and the new tip by a person.** The grey placeholder in the answer bar is about 3 : 1 on white by my calculation, not by measurement, and nobody has judged whether the tip hides anything important on the nine recording pictures it sits on; I looked at all nine at 1440 × 900 before answering, not in every state.
- **The layout match against the reference by a designer.** I measured the reference site and compared screenshots; sizes were not compared pixel by pixel, and nobody else has reviewed the result. Window sizes other than the five listed, browser zoom, and a real projector or large display were not checked.
- **Word-icon placement and fallback.** The six word icons came as a folder with no instructions; putting them on the vocabulary card fronts was my reading of the file names and has not been confirmed. The code-drawn fallback (used when a picture is missing) was only seen in screenshots, not tested automatically.
- **Art direction.** Nobody has checked the supplied pictures against the three reference images (still missing), or judged the crops used for six vocabulary cards, the speaker-badge positions or the walking-game cut-outs. The 24 code-drawn action cards do not match the supplied style.
- **The 3D walking game on real hardware.** It ran in headless desktop Chrome only. Frame rate, smoothness, battery use and behaviour on phones, tablets, integrated graphics, or when the browser loses the WebGL context were not measured or tested. The automatic switch to the flat view when WebGL is missing was not exercised by disabling WebGL; only the `?walk=2d` and reduced-motion routes to the same code were.
- **The 3D corridor as artwork.** It is my reconstruction of the supplied picture and has not been reviewed by an illustrator.

## Open items

1. Approve or replace reading passage R-A3 (release blocker).
2. Supply performed voice recordings, especially the Stage 2.4 pairs (release blocker).
3. Supply the missing artwork listed in the README (24 action cards, six vocabulary pictures, three outcome frames, a cable-free start frame, layered corridor files) and the three reference images, and confirm whether the supplied set is approved final art (release blocker).
4. Confirm near-miss tuning, the Stage 2.4 replay rule and the recording limits (see README).
5. Editorial review of interface microcopy that is not in the curriculum script.
6. Run the manual checks listed under "Not tested" before any learner sees this.
