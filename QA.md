# QA record — Module 2 / Segment 2: Watch Out!

This file lists the tests that were actually run, their results, and what was not tested. Dated 28 December 2026, with the latest results of 30 December 2026 first.

## Decluttered layout, 30 December 2026 (latest; replaces the counts below)

The screens were simplified to match Segments 6 and 8: one instruction bar, no narrator panel, no stage label, no previous arrow, sound and captions in the menu. Sections 1, 2 and 4 below describe the earlier layout; where they mention the narrator panel, Back / Next, Hide / Show or text reminders, those parts no longer exist and this section applies.

| Command | Result on the final code |
|---|---|
| `node tools/validate.mjs` | 2,166 checks passed |
| `--only=linear` (all 49 screens played in order) | 33 passed, 0 failed |
| `--only=walk,mic,gate` | 33 passed, 0 failed |
| `--only=access,layout` | 19 passed, 0 failed |
| `--only=narrator` | 27 passed, 0 failed |
| `--only=audit --fast` at 1440 × 900, 1280 × 720, 768 × 1024 and 375 × 667 | 185 states on 49 screens at each size, 0 faults |
| `node dev-menu/check.mjs` | 22 passed, 0 failed |

Each browser run includes one check for console and network errors.

- **New narrator checks:** her words and portrait appear in the instruction bar while she speaks and the instruction comes back afterwards; Listen again; the task line that stays on 2.5.2; the hint only in the feedback bar; one way on at a time; Previous screen and Sound in the menu.
- **Looked at by me:** all 49 screens at 1366 × 768 as finished screens; a selection at 375 × 667 and 768 × 1024; 24 in-between states (recording, wrong answer, tone choice and so on) at 1920 × 1080.
- **Found and fixed:** the stage name was squeezed on the phone walking screen (2.1.2); the speech bubble covered the supervisor's face (2.5.6); the example sentence was shown twice after a spoken answer; the testing menu's button covered the back button.
- **Failed runs:** several runs broke off because too many browsers ran at once and the computer ran out of memory. They were repeated two or three at a time and passed.
- **Not checked:** the same things as under [Not tested](#not-tested), including sound by ear, Safari, a real phone and a screen reader.

## Summary (earlier layout, 28 December 2026)

- **This record is for the build with the supplied illustration set, the three.js walking game with its 3D endings, the six supplied word icons, the microphone bar from the Figma component, the layout matched to the course's Module 1 / Segment 1 build, and the narrator: her own screen at the segment opening and at every stage opening, her panel in the bottom dock, the overlap fixes, the tidied say round (2.2.8), and the second change of 28 December 2026: 24 generated action cards, larger and darker small text, fuller 2.2.9 / 2.4.8 / 2.6.5, and shorter phone layouts.** Every result in sections 1 and 2 comes from runs made on 28 December 2026 with the generated cards in place, unless a line says otherwise. The seven suites and the four audit sizes were run as separate processes side by side (`--only=… --port=…`), the audit with `--fast`. The walk, mic and gate suites ran just before the last cards were added. After the desktop runs there were two small edits: the phone-only layout of the listening rounds (layout suite and 375 × 667 audit run again after it) and a hairline at the edge of the generated cards (checked by screenshot on 2.3.2 only). Measured values quoted in the tables below (seconds, metres, colours) are from the earlier run the same day.
- **Data validation:** 2,063 checks passed, 0 failed (142 of them check the narrator's lip sync).
- **Browser smoke tests:** 102 checks passed, 0 failed, across seven suites (linear 32, walk 20, mic 9, gate 3, layout 4, access 14, narrator 19, plus 1 runtime check). All were repeated, with the four layout audits, after the narrator's lip sync, the talking portrait and the smaller type sizes were added, in headless Google Chrome with WebGL available.
- **Layout audit (separate command):** 232 screen states at each of 1440 × 900, 1280 × 720, 768 × 1024 and 375 × 667, with no overlap, clipping, covered control or unintended scrolling found by the script.
- **All 49 screens** were played in order from a clean start, without debug mode, to the end state.
- **Not verified by a person:** nobody has listened to the audio or used a real microphone, phone or screen reader. Details under [Not tested](#not-tested).
- **Release blockers remain:** unapproved reading passage, synthetic voices, artwork that is partly AI-generated and not signed off. See the README.

## Environment

| Item | Value |
|---|---|
| Browser | Google Chrome 159.0.8154.113, headless, driven by puppeteer-core |
| OS | macOS 27.2.1 |
| Node.js | 24.21.0 |
| Server | `tools/serve.mjs` on localhost |
| Audio | Muted (`--mute-audio`); files load and play in real time, but were not heard |
| Microphone | Chrome's fake capture device (`--use-fake-device-for-media-stream`), except in the denied and unsupported tests |
| Viewports | 1440 × 900 for functional runs (1280 × 720 for the narrator suite); 1920 × 1080, 1366 × 768, 820 × 1180 and 390 × 844 for the layout suite; 1440 × 900, 1280 × 720, 768 × 1024 and 375 × 667 for the layout audit |

## How to repeat

```bash
npm install          # once, for the browser tests
npm test             # validation, then the seven browser suites (about 20 minutes)
npm run audit        # layout audit at four window sizes (about 15 minutes; not part of npm test)
```

## 1. Data validation (`npm run validate`)

Result: **1,921 checks passed.**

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
| Manifest: 121 voice entries match the script text and exist on disk; 8 ambience files; font file; three reference images listed | Pass |
| Narrator: the six opening lines exist, are narrator lines and are not assessed; the welcome line announces four goals and four are listed | Pass |
| Narrator: every one of the 49 screens has something to show when it opens (a narrator line of that screen, or a text reminder) | Pass |
| Narrator: each of the four text reminders is taken unchanged from a line or instruction that comes earlier in the segment | Pass |
| Narrator: no assessed line is spoken by the narrator, so none can appear in the narrator panel | Pass |
| Narrator's own screen: her clip, animated picture and still frame are in `assets/art/narrator/` and are local files; the board has its heading; the opening draws her figure and a Continue button; `narrator-figure.js` has no remote reference | Pass |
| Stage openings: the first screen of every stage has the goals (2.1.1) or a narrator line that is not assessed and gives the board at least two sentences; the stage label reads “Stage 2 of 6”; `app.js` calls the stage opening | Pass |
| No remote resource references in `index.html`, `styles.css`, `app.js` | Pass |

The validator also reports, as information: reading R-A3 is 128 words and **not approved**; all three reference images are **missing**; 48 scene specs use supplied pictures and 24 action cards were generated with ChatGPT in the same style.

## 2. Browser smoke tests (`node tools/smoke-test.mjs`)

### linear — full learner run (32 checks, all pass)

Clean storage, no debug mode. The test presses Start and completes every screen the way a learner must: holds Space to walk and releases on the warning, opens the six cards in a non-linear order, records or practises aloud, answers every question, places the three reasons, listens to both comparison clips, and presses Continue on the final screen.

| Check | Result |
|---|---|
| Home shows Stage 1 open and five stages locked | Pass |
| The narrator's own screen opens each of Stages 2.2 – 2.6: the board shows “Stage 2 of 6” … “Stage 6 of 6”, the stage name and every sentence of her line (2, 3, 3, 2 and 3 sentences); her panel and the instruction bar are hidden meanwhile | Pass |
| All 49 unique screen IDs visited, in content order (cards in the learner's order: 2.2.6, 2.2.3, 2.2.7, 2.2.2, 2.2.5, 2.2.4) | Pass |
| 49 screens saved complete; six stages complete | Pass |
| Trolley: no trigger while standing still for 2 s | Pass |
| Trolley: warning after 3–6 s of walking (3.27 s in the recorded run) | Pass |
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
| 3D view starts: the page reports the three.js renderer and the WebGL canvas holds a varied picture (332 distinct colours in a 160 × 90 sample) | Pass |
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

All 49 screens in their answered state, the five stage openings (the narrator's own screen, measured once she has finished) and home, at 1920 × 1080, 1366 × 768, 820 × 1180 and 390 × 844. Automated checks per screen: no horizontal scroll, no element past the viewport edge, no squashed columns, no clipped button or transcript text, no button under 40 px. The clipped-text check also covers the answer bar, the tip above it and the note under the picture.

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

Screenshot review of the say round 2.2.8 after it was tidied (28 December 2026), looked at by me, with the fake microphone:

- **What changed:** the six words became one row of small chips; the card became one centred column (picture beside the word and its speaker, answer bar, then the bar's row of note and buttons); “Next word” moved into that row; three repeated texts were taken off (the “Word n of 6…” line, “Listen to the example” under each speaker, the “Example” box under the card); the narrator panel returns to her first line when a new word starts.
- **1440 × 900 and 1280 × 720:** locked while the example plays, ready, recording, recording ready, comparing, the second word (two speakers, long word) and practise-aloud.
- **768 × 1024:** the second word (chips in three columns). **375 × 667:** ready, comparing (scrolled to the card's foot) and practise-aloud (chips in two columns, card stacked and centred).
- Found and fixed while looking: a tick showed on every chip; on the tablet six chips in one row squeezed the words to four lines and put the tick on top of “Stop”; “/ LOOK OUT” started a line with the slash.
- Not looked at: the microphone error state on this card, the last word (no “Next word”), reduced motion, captions on, and a later review visit.

### narrator — her own screen, the stage openings, the panel and the dock (19 checks, all pass)

Run at 1280 × 720 with audio in real time. The first six checks play the first screen as a learner; the rest open screens directly with the debug address, because a learner cannot jump to a locked screen.

| Check | Result |
|---|---|
| The first screen opens on the narrator's own screen: her figure, the board with its heading, Continue not yet offered; the instruction bar and the dock panel are not shown | Pass |
| Her clip (750 × 900 video) runs while her voice is heard | Pass |
| Lip sync: the mouth on screen is the shape for the sound at the recording's playing position (measured frame by frame for about nine seconds) | Pass |
| Her mouth is shut when she has finished | Pass |
| The portrait in the dock talks too: its mouth follows her line on the story picture and is shut afterwards | Pass |
| The four goals come up on the board as she says them; Continue is offered, with keyboard focus, when she has finished | Pass |
| Continue brings back the story picture, the instruction bar and her panel; the panel follows her next line (“2 / 2”, Back / Next shown) | Pass |
| When the screen is done the feedback bar takes the narrator's place (same slot; nothing is added over the stage) | Pass |
| The dock is in the page flow: no fixed or absolute parts, it starts where the stage ends and ends inside the window | Pass |
| The speaker button plays the shown line again once the voice is free (2.1.3) | Pass |
| A wrong answer puts the hint in the feedback bar (2.6.2) | Pass |
| Closing the hint gives the narrator panel its place back and moves keyboard focus to it | Pass |
| Back and Next move between the task line and the hint, with the step count (“1 / 2” → “2 / 2”) | Pass |
| Hide folds the panel to a small button and moves focus to it; the choice survives a reload; Show brings the panel back | Pass |
| A screen without a narrator line (2.3.2) shows its text reminder, with the speaker button disabled | Pass |
| The last screen of a stage (2.1.5) names the stage that comes next | Pass |
| Continue from there opens Stage 2.2 on the narrator's own screen: “Stage 2 of 6”, the stage name, her line for that stage as two points, Continue not yet offered, the card hub not yet shown, no instruction bar or dock panel | Pass |
| Continue brings the card hub; the line she has just said is not spoken again, is saved as heard, and is in her panel | Pass |
| Coming back to the hub from a word card does not show the opening again | Pass |

### audit — overlap, clipping and scrolling at four window sizes (`npm run audit`; 8 checks, all pass)

Run on 28 December 2026 on the final code (after the narrator's own screen was added), separately from `npm test`. Clean storage, no debug mode. Voice clips are played at high speed (`--fast`) so that one size takes about four minutes; nothing else is changed. The script plays all 49 screens in order as a learner and stops at each state to measure the page:

- **States measured (232 at each size; 237 before the 2.2.8 change, when the narrator could be one step back on five of its rounds):** the narrator's own screen as it opens and when Continue is offered, then the story picture; the five stage openings when Continue is offered; every screen as it opens, with the narrator panel open and again folded away; recording screens when ready, while recording, with the recording ready, in practise-aloud, with the tone chosen and when comparing with the example; the narrator one step back; both sides of each word card; a wrong first answer on 2.3.2, 2.4.2 and the reading questions; the reading passage, the reason cards placed and resolved; every screen when finished, with the feedback bar up; the end screen; home at the start and with everything done; the menu, My Words and My Notes.
- **What counts as a fault:** two controls, two lines of text or two filled boxes that overlap without one being inside the other; anything in the dock or the header over the stage; a control whose centre is covered by something else; text cut off by its box or running out of the card or button it sits in; anything off the edge of the window; sideways scrolling; any page scrolling where the screen is meant to fit one window; a collapsed box; two controls closer than 3 px.

| Window | States | Faults | Screens | How the page behaves |
|---|---|---|---|---|
| 1440 × 900 | 232 | 0 | 49 | One window, no scrolling. Drawn at 113 % (2.6.3 at 109 %) |
| 1280 × 720 | 232 | 0 | 49 | One window, no scrolling. 2.3.10 and 2.6.2 drawn at 88 %, 2.6.3 at 84 %, the rest at 100 % |
| 768 × 1024 | 232 | 0 | 49 | The page scrolls on 20 screens, as intended at this width; the dock stays at the foot of the window |
| 375 × 667 | 232 | 0 | 49 | The page scrolls on every screen, as intended; the dock stays at the foot of the window |

At every size the narrator was on her own screen at the segment opening and at all five stage openings. Her panel was open on 47 screens (on 2.1.1 after her own screen) and folded away on the same 47; 2.3.1 and 2.4.1 only present the line she has just said on the stage opening, so they are complete as soon as they appear and show the feedback bar from the start. The feedback bar replaced the panel on 43 screens (the six word cards return to the card hub without feedback). No console errors, failed requests or requests to another host in any of the four runs.

**The same audit on the build before this change** (commit `ab91d03`, run on 28 December 2026 with an earlier version of the audit script): 1440 × 900 — 45 faults in 178 states; 1280 × 720 — 136; 768 × 1024 — 342; 375 × 667 — the run could not get past 2.3.2, because the floating buttons covered the answer it had to press, with 112 faults on the 17 screens it reached. That earlier script still counted two things that are not faults (text inside closed “show the words” sections, and wrapped inline text), mostly at 768 × 1024, so the tablet and phone numbers are too high; the baseline was not repeated with the final script.

**Limits of the audit.** It is a script I wrote for this build, checked against screenshots but not against an independent tool. It measures boxes; it cannot judge whether a screen looks good. It does not look inside pictures (labels drawn in an illustration), and it did not cover: hover and focus looks, the microphone-denied and unsupported messages, captions switched on, reduced motion, transcript-support mode, or a wrong first answer on screens other than the ones listed. An earlier run of the audit missed a card whose content was slightly taller than the card (2.2.8 at 1280 × 720, found in a screenshot); the script was extended to catch that and the runs above were made afterwards.

New narrator (orange safety vest), later on 28 December 2026, looked at by me: frames of the finished clip at full size, and at 1280 × 720 and 375 × 667 the segment opening while she speaks, with all goals shown (375 × 667 only), and the portrait in the dock. The review below was made with the earlier figure and was not repeated in full.

Screenshot review of the narrator's own screen (28 December 2026), compared by eye with the supplied screenshot of the Module 1 / Segment 1 opening, looked at by me:

- **1280 × 720:** while she speaks the welcome line (heading only, Continue greyed out, her arm towards the board); with all four goals and Continue offered; the story picture after Continue, with her panel back in the dock and the new portrait.
- **1440 × 900, 768 × 1024, 375 × 667:** with all four goals and Continue offered (on the phone also scrolled to the foot of the board).
- **Stage openings:** Stage 2.3 at 1280 × 720 while she speaks (third sentence highlighted, Continue greyed out), when she has finished, and the screen that follows; Stage 2.6 at 1280 × 720; Stage 2.2 at 768 × 1024 and 375 × 667; Stage 2.4 at 375 × 667.
- **Reduced motion, 1280 × 720:** the segment opening and the Stage 2.3 opening, about four seconds in. The page draws her still picture only (no video element), and the board and its sentences look the same as without it.
- **Captions on, 1280 × 720:** the segment opening while she reads the first goal, with the captions line under her screen showing the same sentence and nothing covering the board; the Stage 2.2 opening after her line had ended (captions line empty).
- Not looked at: the other stage openings at each size, a later visit (Continue offered at once), reduced motion and captions at any other size, and any window size other than these four.

Screenshot review after the narrator and dock were added (28 December 2026), looked at by me, not by a designer. The 2.1.1 entries describe the goals card that her own screen has since replaced:

- **1280 × 720:** home at the start; 2.1.1 with the goals card; 2.1.2 finished; 2.1.3 with the narrator speaking and folded away; 2.2.8 with the recording ready and when comparing; 2.3.2 after a wrong answer (with the hint's close button); 2.5.4 with the recording ready; 2.6.2 after a wrong answer (before the close button was added) and when finished.
- **1440 × 900:** word card 2.2.2 with the narrator folded away.
- **768 × 1024:** 2.1.3 before answering; 2.4.2 after a wrong answer; 2.5.4 before answering (before the last spacing changes) and with the recording ready.
- **375 × 667:** 2.1.1 with the goals card; 2.1.3 before answering; 2.2.8 before answering and when comparing; 2.6.1 with the passage open; 2.6.2 after a wrong answer and when finished. With a three-line narrator line the dock takes about a quarter of this window's height; folding the narrator away leaves one row of buttons.
- Not looked at: the other screens and states at each size. The audit saved a screenshot of every state, but I opened only the ones listed.

### access — keyboard, support modes, reset (14 checks, all pass)

| Check | Result |
|---|---|
| Tab reaches Start; the focused control has a visible focus indicator | Pass |
| Continue on the narrator's own screen receives focus when she has finished; Enter goes on | Pass |
| Continue receives focus when a screen completes; Enter advances | Pass |
| Space holds to walk and releases to stop | Pass |
| Picture answer chosen with Enter | Pass |
| Vocabulary card flips with Enter and Space | Pass |
| Menu opens with Enter, closes with Escape, focus returns to the menu button | Pass |
| Transcript-support mode shows the words on request and is saved as supported, not unaided | Pass |
| Captions: narrator lines show in her panel, and in the captions line while the panel is hidden; the assessed warning shows in neither | Pass |
| Start again asks first, then clears progress, words and notes, and keeps settings | Pass |
| Reduced motion: 2.1.1, the trolley activity (on the still 2D view, no 3D canvas) and an urgency question all complete | Pass |

Reason sort (2.6.3) keyboard and drag behaviour was tested in the Stage 2.6 gate run below.

### runtime (1 check, pass)

No uncaught errors, no console errors, no failed requests and no request to any host other than localhost, across all suites.

### Testing menu (`node dev-menu/check.mjs`; 22 checks, all pass) — delete this section with the `dev-menu/` folder

Run on 28 December 2026 in headless Chrome, separately from `npm test`, which runs without the menu. Checked: the button is at the top-left corner (0, 0) and the menu starts closed; it lists Home and all 49 screens; the page on show is the one highlighted entry (`aria-current`), scrolled into view and named on the button, on home, after a jump, and after the app itself moves on; choosing a page closes the menu and opens that page (a locked page by one reload into debug mode, later pages in place); a click outside closes the menu without pressing the Start button under it; Escape and the button close it; at 1440 × 900, 1280 × 720 and 920 × 600 the button overlaps no button or heading on home, 2.1.3 or a stage opening, and at 768 × 1024 and 375 × 667 it sits in its own strip above the page; the open menu fits each window; `?devmenu=0` hides it; no console errors. Screenshots looked at by me: menu open on 2.4.5 at 1280 × 720, closed and open on 2.1.3 at 375 × 667, closed on 2.1.3 at 920 × 600. After the line was added to `index.html`, the complete `npm test` and the four-size audit were run again (they are the runs reported in this file), and this check was repeated after the 2.2.8 change. Removal was tried once: with the folder moved away and the line left in `index.html`, the validator fails with a message naming the line.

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
| Request after the first narrator screen | Only the segment opening used the narrator's own screen | Every stage now opens on it, with the narrator line the script already gives that stage's first screen (no new spoken words). The first screen then does not repeat the line |
| Layout audit after the stage openings | Not a layout fault: my audit's bookkeeping expected the narrator panel on all 49 screens, but 2.3.1 and 2.4.1 are now complete as soon as they appear (their only content was the line she has just said), so the feedback bar is up from the start | The audit counts those two screens separately and now also requires all five stage openings to have been measured |
| Review of the first narrator version against the reference screenshot | The narrator had no screen of her own: the opening goals were a card laid over the story picture, and she was only a small portrait in the dock | The first screen opens on her own screen, built like the Module 1 / Segment 1 opening (figure on the left, goals on a board, Continue). Tests, audit and validator were extended and repeated |
| First complete `npm test` run after the narrator and dock (92 passed, 1 failed) | **At 390 × 844 the replay button on the 2.1.3 picture was 34 px**, under the 40 px minimum for buttons in the stage. I had made it smaller during the phone fixes | Back to 40 px; the label beside it moves along. The audit and the complete run were repeated |
| My own review of the changed code, same day | Closing a hint with the keyboard dropped the focus (the close button disappears); the narrator showed greyed-out Back / Next arrows and “1 / 1” on the many screens with a single line, next to the screen arrows | Focus moves to the narrator's Hide button; Back, the count and Next appear only when there is more than one line |
| Layout audit of the previous build, 1280 × 720 and narrower | **The previous / next arrows and the menu button sat on top of stage content** (transcripts, answer boxes, buttons, the card hub, summary cards) whenever feedback was up. They were `position: fixed`, and were lifted by the height of the feedback sheet, which was itself fixed over the stage | Menu, narrator, feedback and arrows are now one grid row (the dock) under the stage, in the page flow. Feedback appears in the narrator's slot, so nothing moves or covers the stage |
| Layout audit of the previous build, all desktop sizes | On every recording screen **the tip sat 7–8 px over the answer bar**, and on tone screens over the microphone button: tip and bar were two separately positioned boxes with a negative offset between them | Tip and bar are one flex column with a gap |
| Layout audit of the previous build, 1280 × 720 | “Next word” on 2.2.8 was 4 px over the answer bar | The say card lays out hint, picture, word and answer stack as grid rows |
| Layout audit of the previous build, 768 × 1024 | The stage name was cut off with “…” on many screens | The name may wrap to a second line at tablet and phone widths |
| Layout audit of the previous build, 375 × 667 | Menu and arrows covered answers (the audit could not press an answer on 2.3.2); the replay chip covered the “You” label and the answer bar covered the “Trolley” label on 2.1.3; the menu's close button was 1.6 px from the first item | The dock (above); on phones the answer bar sits under the picture, the chip is one small line and the replay button is smaller; the menu has a margin under its header |
| Layout audit of this build, 375 × 667 | Reading passage on 2.6.1 ran out of the bottom of its card (the card had a maximum height but did not clip or scroll) | The passage card grows with its text |
| Layout audit of this build, desktop sizes | The page scrolled by 1 px (the hidden live region for screen readers added a pixel); with the dock in the flow the home page no longer fitted 1280 × 720 or 1366 × 768 | Live region no longer adds height; the home roadmap spacing follows the window height. Home measured by script without scrolling at 1440 × 900, 1280 × 720, 1920 × 1080, 1366 × 768 and 1024 × 768 |
| Audit screenshot, 2.2.8 at 1280 × 720 | After practise-aloud, **the word “null” was printed before the Example button** (the code appended an empty value where the “My recording” button goes). Present in the previous build too | The button is only added when there is a recording |
| Same screenshot | The say card's content was a few pixels taller than the card once the example row appeared; the audit had not flagged it | The opening hint line is dropped once the learner has answered; the audit now checks text against the nearest card |
| narrator suite, first runs | Two faults in my test, not in the app: it jumped to a locked screen and was sent home, and it pressed the narrator's Back button while a hint had the panel's place | The test opens later screens with the debug address. The second one showed a real gap, though: **a hint stayed in the narrator's place until the next answer, so the learner could not get back to the narrator's line.** Hints and notes now have a close button |
| Layout audit, 1440 × 900 | In one run the audit left the narrator folded away from 2.4.1 to the end (it pressed Show just as the feedback bar took the panel's place), so those screens were measured with the panel closed only | The audit restores the panel through the setting, also folds it on the word cards, and now fails unless the panel was open and folded on all 49 screens |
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

### Second change of 28 December 2026

| Found by | Defect | Fix |
|---|---|---|
| Screenshot review | 24 Stage 2.3 cards were grey code drawings beside illustrated scenes | Generated in the supplied style; props run on to the edge of the frame |
| Screenshot review | "Warning 1 of 8" covered the learner's face on 2.3.2 and repeated the count | Label removed; "Safe action" now sits at the foot of the picture |
| Screenshot review | Large empty areas on 2.2.9, 2.4.8 and 2.6.5 | Listen card centred with a larger speaker; clue cards fill the stage; closing picture enlarged with the three words beside it |
| Screenshot review | Hints, notes and locked items too small or too pale | Smallest stage text raised from about 12 – 12.6 px to 13 – 14 px; greys darkened; locked items keep readable text |
| Screenshot review | "Listen" on an open clue card (2.4.8) was dark on dark | Label is white again |
| Screenshot review | Phone: answer pictures (2.3.x) and Start (home) were below the visible area | Situation and speaker side by side; compact stage list |
| Layout suite, 390 × 844 | The first phone layout of 2.3.x left the speaker's card without a box | Layout rebuilt; suite run again and passed |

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
| Layout | 1920 × 1080, 1366 × 768, tablet, narrow mobile | Pass (layout suite at those four sizes; layout audit at 1440 × 900, 1280 × 720, 768 × 1024 and 375 × 667; screenshot review of the listed screens) |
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
- **Placeholder contrast and the new tip by a person.** The placeholder in the answer bar was made darker on 28 December 2026 but its contrast was not measured, and nobody has judged whether the tip hides anything important on the nine recording pictures it sits on; I looked at all nine at 1440 × 900 before answering, not in every state.
- **The layout match against the reference by a designer.** I measured the reference site and compared screenshots; sizes were not compared pixel by pixel, and nobody else has reviewed the result. Window sizes other than the five listed, browser zoom, and a real projector or large display were not checked.
- **Word-icon placement and fallback.** The six word icons came as a folder with no instructions; putting them on the vocabulary card fronts was my reading of the file names and has not been confirmed. The code-drawn fallback (used when a picture is missing) was only seen in screenshots, not tested automatically.
- **Art direction.** Nobody has checked the supplied pictures against the three reference images (still missing), or judged the crops used for six vocabulary cards, the speaker-badge positions or the walking-game cut-outs. The 24 action cards generated with ChatGPT were looked at by me one by one for the right action and the same character; no illustrator, teacher or client has reviewed them, and no learner has shown that the four pictures of a round can be told apart at phone size.
- **The 3D walking game on real hardware.** It ran in headless desktop Chrome only. Frame rate, smoothness, battery use and behaviour on phones, tablets, integrated graphics, or when the browser loses the WebGL context were not measured or tested. The automatic switch to the flat view when WebGL is missing was not exercised by disabling WebGL; only the `?walk=2d` and reduced-motion routes to the same code were.
- **Stage openings by a person.** Each sentence comes up by the clip's elapsed share, not by real word timing; nobody has judged whether that looks right, or whether 2.3.1 and 2.4.1 still earn their place now that their line is said on the stage opening. The opening was not tried with the sound blocked, with the device-voice fallback, or with reduced motion.
- **The narrator figure outside Chrome.** Safari cannot show the transparent video and gets the still picture with the same lip sync and blinks; that path was run in Chrome posing as Safari, not in Safari itself, and the fall-back when the video fails to load was not run. Reduced motion (still frame only) was looked at on two screens at 1280 × 720 only. Her lips follow the sounds of each recording, checked by script and on still frames; nobody has yet watched it with the sound on.
- **Sign-off for the narrator's pictures.** The drawing was supplied; the mouth shapes and blinks were generated from it with ChatGPT and nobody has approved them.
- **The narrator by a person.** Nobody has heard the six new opening clips (synthetic, like the rest) or judged the opening's length (about 25 seconds before the first action). Her own screen, the panel and its buttons were not tried with a screen reader, on a real phone or by a learner. The portrait is a crop of a supplied picture and has not been approved as the narrator's picture.
- **The narrator's wording by an editor.** The six opening lines are new; the four goals are the four learning outcomes in the build spec, word for word. The reminders reuse earlier sentences. “Stage complete” and “Next: …” are interface text. None of this has been reviewed.
- **The audit's blind spots**, listed under the audit above: captions on, reduced motion, transcript support, microphone error messages, hover and focus looks, and window sizes other than the four audited and the four in the layout suite.
- **The 3D corridor as artwork.** It is my reconstruction of the supplied picture and has not been reviewed by an illustrator.

## Open items

1. Approve or replace reading passage R-A3 (release blocker).
2. Supply performed voice recordings, especially the Stage 2.4 pairs (release blocker).
3. Supply the missing artwork listed in the README (six vocabulary pictures, three outcome frames, a cable-free start frame, layered corridor files) and the three reference images, and confirm whether the supplied set is approved final art and whether the 24 generated action cards may be used (release blocker).
4. Confirm near-miss tuning, the Stage 2.4 replay rule and the recording limits (see README).
5. Editorial review of interface microcopy that is not in the curriculum script, and of the six new narrator opening lines (`n_open_*` in `src/content/segment2.js`).
6. Run the manual checks listed under "Not tested" before any learner sees this.
