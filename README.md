# Module 2 / Segment 2 — Watch Out!

An interactive HTML learning experience: 49 screens in six stages (2.1 – 2.6), played as one continuous lesson. The learner carries a box through a workplace, hears a warning, learns six warning words, listens for them in noisy places, judges urgency from the voice, gives warnings aloud and reads why warnings are short.

**This is a playable preview build.** Most screens use the supplied illustration set; the 32 action cards in Stage 2.3 and two other pictures were generated with ChatGPT in the same style and are not signed off. All voices are synthetic and the reading passage is an unapproved draft. See [Preview versus production](#preview-versus-production) before any release.

## Run it

Requires Node.js 18 or newer. Nothing else is needed to play the lesson: no build step, no CDN, no keys, no network access at runtime. The one third-party library, three.js (used for the 3D walking game), is bundled in `vendor/three/`.

```bash
npm run dev            # serves the folder at http://localhost:8080
# or
node tools/serve.mjs 8080
```

Open `http://localhost:8080/` and press **Start**.

The app must be served over `http://localhost` or HTTPS. Opening `index.html` from the file system does not work, because browsers block ES modules and the microphone on `file://` pages.

| Command | What it does |
|---|---|
| `npm run dev` | Local static server on port 8080 |
| `npm run validate` | Data validation: 49 IDs, routing, answer keys, line / art / audio references, manifest |
| `npm test` | Validation, then the browser smoke tests (needs `npm install` once, and Google Chrome) |
| `npm run audit` | Layout audit: plays all 49 screens at 1440 × 900, 1280 × 720, 768 × 1024 and 375 × 667 and reports overlapping, covered or clipped elements and unwanted scrolling (about 15 minutes; one size with `node tools/smoke-test.mjs --only=audit --fast --size=1280x720`) |
| `npm run assets` | Rewrites `assets/manifest.json` from the content file |
| `npm run assets:audio` | Regenerates the preview audio (macOS only: uses `say` and `ffmpeg`) |
| `node tools/import-art.mjs "<path to Assets folder>"` | Re-imports the supplied illustrations into `assets/art/` (needs `ffmpeg` and `cwebp`) |

The browser smoke tests play audio in real time, so the full run takes about 20 minutes. Run a single suite with `node tools/smoke-test.mjs --only=walk` (suites: `linear`, `walk`, `mic`, `gate`, `layout`, `access`, `narrator`; `audit` runs only when named); add `--shots=<folder>` to save screenshots.

## Browser support

| Browser | Status |
|---|---|
| Google Chrome 159 (macOS, headless, WebGL on) | Tested: see [QA.md](QA.md) |
| Edge, Safari, Firefox, Chrome on Android, Safari on iOS | **Not tested.** The code uses only widely supported features (ES modules, MediaRecorder, Web Audio, CSS grid), and falls back where a feature is missing, but none of this has been verified on these browsers. |

What the app does when a feature is missing:

- **Autoplay blocked:** a persistent **Enable sound** control appears; the queued audio plays after the click.
- **Audio file missing or unplayable:** the line is spoken with the browser's speech synthesis; if that is also unavailable, the line is shown as timed text (assessment warnings are never shown as text, so the learner is offered the labelled transcript-support route instead).
- **No MediaRecorder or no microphone:** the microphone button is disabled with an explanation and **Practise aloud without recording** stays available.
- **No localStorage (private mode):** the lesson still plays; progress is not kept after the tab closes.

## Microphone and privacy

- The microphone is requested only after the learner presses the microphone button on a speaking screen. Nothing is requested on page load.
- Recordings stay in memory in the page. They are not uploaded, not written to localStorage, and are discarded when the learner leaves the screen. Microphone tracks are stopped when recording ends or the screen changes.
- There is no speech recognition and no scoring of pronunciation, accent or loudness. After each attempt the learner hears the example and compares for themselves.
- If the microphone is denied, busy, absent or unsupported, the learner can use **Practise aloud without recording**. That is saved honestly as `mode: "aloud"`, never as a recording.
- Saved locally (localStorage key `m2s2.watchout.state.v1`): completed screens, answers and attempt counts, the trolley outcome, My Words, My Notes, settings, and the optional prediction text typed on 2.6.1.

## Where things are

```
index.html                 shell (roadmap home, stage view, bottom dock, menu)
src/app.js                 router, screen lifecycle, feedback sheet, menu, captions, sound gate
src/narrator.js            the narrator panel in the dock (follows the narrator's voice,
                           back / next, hear again, hide)
src/narrator-figure.js     the narrator as a figure on her own screen (talking clip, still picture)
src/narrator-board.js      her own screen: figure, caption with the spoken word highlighted, Skip / Continue; the stage openings
src/styles.css             design system (layout, type and spacing follow the reference site)
src/content/segment2.js    SINGLE SOURCE OF TRUTH: 49 screen records, every spoken line,
                           options, answer keys, feedback, the reading passage, UI microcopy
src/content/scenes.js      scene specifications: which supplied picture(s) each screen shows,
                           speaker-badge positions
src/content/art-layers.js  generated by tools/import-art.mjs (walking-game layers, card colours,
                           word icons)
src/components/            one component per screen type (story, walk, speak, listen, …);
                           walk3d.js is the three.js view of the walking game
vendor/three/              three.js r187 (MIT licence), bundled so nothing loads from a CDN
src/engine/                state, audio, recording, scene animation, LMS adapter
src/art/                   interface icons, and code-drawn figures, props and backgrounds
                           (no scene uses the drawn figures any more)
assets/art/                supplied illustrations (scenes/, cards/), the walking-game layers
                           cut from them (walk/), the six word icons (words/) and the
                           pictures supplied on their own (supplied/); generated/ holds the
                           ChatGPT pictures; index.json maps
                           source file → output
assets/audio/              preview voice files and ambience loops
assets/ui/mic.svg          microphone icon exported from the Figma component
assets/manifest.json       every audio and art asset with its status
                           (supplied / derived / preview / missing)
references/                expected location of the three art reference images (empty)
tools/                     server, art importer, asset builder, validator, smoke tests;
                           tools/lib/layout-audit.mjs is the overlap check behind `npm run audit`
QA.md                      what was tested, results and limits
```

The visual design (dark navy frame, light rounded panel, Outfit typeface, roadmap home page, stage header with progress dots, instruction bar, option cards, feedback bar and menu button at the bottom) follows the course's Module 1 / Segment 1 build at `module-1-segment-1.vercel.app`. An earlier pass followed `segment-5-reading.vercel.app`, which belongs to the same design family; where the two differ, the Module 1 / Segment 1 build wins. The Outfit font file is bundled locally under the SIL Open Font License.

### Layout rules taken from the reference site

These were measured on `module-1-segment-1.vercel.app` as it stood on 23 December 2026, at 1440 × 900. If the reference changes, these are the places to update.

| Rule | Where it lives |
|---|---|
| **One screen, one window.** On a desktop window (wider than 900 px and at least 560 px tall) the stage fills the window and nothing scrolls. Pictures take the height that is left. Everything else is drawn at the window's zoom (1 at 1366 × 768, 1.13 at 1440 × 900, 1.5 at 1920 × 1080) and is made smaller in steps of 0.04 only when it would not fit. Tablets and phones flow and scroll. | `Fit` in [src/app.js](src/app.js); the `body.fit` rules in [src/styles.css](src/styles.css) |
| **Home page.** Grey module line, heavy segment title (52 px at 1440 × 900), stages on a vertical line with the chosen stage as a white card around its text, and on the right the stage name (67 px), one line about it, two number tiles and the Start pill. | `.crumb`, `.map-title`, `.rm-step`, `.rm-txt`, `.ov-title`, `.ov-short` |
| **Stage header.** Back button, progress dots, then the stage name at 33 px × the window zoom (37 px at 1440 × 900). Listen, captions and full-screen buttons at the right. | `.stage-head`, `.st-title h1` |
| **Instruction bar.** White, blue left edge, 22 px text × the window zoom (25 px at 1440 × 900), weight 650. | `.instr` |
| **Type scale and colours.** Nine sizes (`--fs-13` … `--fs-64`); ink `#0E1A40`, grey `#5B6275`. Text is enlarged **once**: on the home page and in the feedback bar the sizes grow with the window width; inside the stage they are fixed and the fit-to-window zoom enlarges them. | top of [src/styles.css](src/styles.css); `body.fit .stage-view` |
| **Cards and options.** White cards, 18 px corners, 16 px padding. An answer is a white card with a 2 px light border and 22 px semi-bold text; the hint above the answers is small grey text. Correct turns green with a dark green border, a wrong pick turns grey. | `.box`, `.act-hint`, `.opt` |
| **Buttons.** Pills, 11 × 24 px padding, weight 650, navy for the main action, light grey for the others, grey text when disabled. In an answer card the action sits at the bottom right. | `.btn`, `.box.col > .row:last-child`, `.act-row` |
| **Microphone screens.** One wide picture (22 px corners) with the answer bar on its bottom edge. The empty bar says what to do in grey (“Tap to speak”, “Tap to answer”, “Listen first…”). Just above the bar, on the picture, a small white tip holds a one-line hint and the other choices as small outlined pills (the main one filled navy); tip and bar are one flex column with a gap, so they cannot touch. A round replay button sits in the picture's top-left corner. Longer content (the example words, a microphone problem, the tone choice) goes in a row under the picture, which is only there when it has something in it. | [src/components/recorder.js](src/components/recorder.js); `.q2-pic`, `.ans-stack`, `.ans-bar`, `.ans-tip`, `.pic-replay`, `.row-btns` |
| **Bottom dock.** One row at the foot of the panel, in the page flow: menu button at the left, the narrator panel in the middle, previous / next arrows at the right. Nothing in it is `position: fixed`. See [Narrator and bottom dock](#narrator-and-bottom-dock). | `.dock`, `.dock-mid`, `.part-nav` |
| **Feedback.** A bar in the dock, in the narrator's place while it is up: green for correct, amber for try again, white for information, a round icon at the left and the Continue pill at the right. | `.fb` |
| **Menu.** One button at the bottom left. Sound on / off and the narrator panel are switches in that menu. | `#menuBtn`; `openMenu` in [src/app.js](src/app.js) |

### Microphone bar (Figma component)

The answer bar and microphone button keep the shape of the Figma component *Group 1* (node `289:2970` in the *Communication design* file): a white pill 1172 × 107 and a navy (`#0F1B41`) microphone button 108.4 across with a white ring, flush with the right end of the bar. The microphone icon is the exported file [assets/ui/mic.svg](assets/ui/mic.svg), used as drawn.

- **One component, every recording screen.** All recording goes through `createRecorder`, so the bar and the tip appear on 2.1.3, 2.1.4, the six say rounds of 2.2.8 and the seven Stage 2.5 speaking screens (2.5.2 – 2.5.8).
- **Sized to its box.** Every measurement is a share of the bar height, and the bar height is 8 % of the width of the picture or card it sits in (between 52 and 76 px). To change the size, edit `--bh` on `.ans-stack` in [src/styles.css](src/styles.css).
- **Where the Figma design and the reference site disagree, and what I chose:**
  - Placeholder text. The Figma bar says “Your audio…”; the reference bar says what to do (“Tap to speak”). The app now follows the reference, because the latest request was to follow it and because the old instruction row under the picture is gone. The placeholder is a mid grey (`#8A90A0`, about 3 : 1 on white), darker than either design, so it can be read.
  - Recording (gradient button with a moving wave, timer in the bar), recording ready and disabled (grey button) keep the look they had before; neither design shows our states.
  - On the white say card (2.2.8) a white bar would not be visible, so the bar is light grey there. On a desktop window the card has two halves, like the other word screens: the picture in its own pale panel on the left; on the right the word, its Listen buttons (one pill per example, with the example's words on it), the answer bar with the microphone inside it, and the bar's own row (a short note on the left, buttons on the right, “Next word” at the right end once the learner has answered), all on one left edge. A tablet shows the picture beside the word with the bar under both. The six words above the card are a row of small chips (picture, word, a tick when said); the word on the card is the outlined one. Three columns of chips on a tablet, two on a phone, where a small picture sits beside the word so the microphone stays near the top.
  - What was taken off this screen, because it repeated something already shown: the line “Word n of 6. Listen, then say it. There is no score.” (the instruction bar, the n/6 counter and the narrator cover it), the words “Listen to the example” under each speaker (still the button's spoken label), and the “Example” box under the card (the example's words are beside its speaker). When a new word starts, the narrator panel goes back to “Listen to the word. Now say it clearly.”
  - On tablets the tip sits under the picture instead of on it, and on phones the answer bar does too. On a small picture they would cover the scene and the labels drawn in it.
  - On a desktop picture narrower than 640 px (the tone screens on a small laptop) the tip shows only its buttons, so it stays on one row.

**Placement follows Segment 7 of the same module** (https://module-2-segment-7.vercel.app/, measured at 1440 × 900 on 29 December 2026): 60 px side margins, 44 px header buttons close to the top edge, the stage name in grey with “Stage *n* of 6” beside it, the task as a large plain heading instead of a white bar, 16 px between the two columns, the stage list centred on the home page, and the narrator, her caption and Skip at the same places on her own screen. Header buttons on every screen: listen again, captions, sound, full screen. Kept from this app: the narrator panel and the screen arrows at the foot, which Segment 7 does not have.

Where this app differs from the reference on purpose:

- **Previous / next arrows stay** at the bottom right. The reference has none; here they are the review navigation the build spec asks for (go back, or move on from a screen that is already complete).
- **Captions button instead of Pause** in the header. The reference has Pause, Listen and Full screen; this app needs a captions switch within reach and has no global pause.
- **Question screens fill the window** (desktop). Stage 2.4: the picture with the voice box under it on the left, the three answers at full height on the right; after an answer the warning's words appear beside the speaker. 2.6.4 and the matching game (2.2.9) fill the height the same way. Tablets and phones stack the same boxes.
- **Answer letters stay** on the urgency and reading questions (A, B, C), as plain grey letters. The reference's answers carry no letter; the build spec names these answers by letter.
- **A wrong pick keeps a small icon** as well as turning grey, and a correct one keeps its tick, so the result is not shown by colour alone.
- The feedback bar keeps a **Continue** button on every screen. The learner chooses when to move on, because the feedback line is also spoken.
- The answer bar has no text box and there is no “Type instead” or “Skip for now”. These screens are speaking practice; the other choice offered is “Practise aloud without recording”.
- No clock or “Clue” button. Those belong to the reference's own content. The narrator has her own screen at the segment opening and a panel in the dock on every other screen (next section).
- Pictures keep their 16 : 9 shape and are centred, because speech bubbles and speaker badges are placed on them by position.
- Stage 2.5 tone screens keep the Calm / Urgent choice in a row under the picture.

### Narrator and bottom dock

Added on 28 December 2026. The narrator follows the pattern of the Module 1 / Segment 1 build, whose source I read on that day (`js/seg1.js`, `js/kit.js`, `js/narrator.js`): the narrator opens the segment with a welcome and the goals, sets the scene, gives a task line on each part, gives feedback, and links to what comes next; every line has a recorded clip and its words are shown at the bottom of the screen while she speaks. That build's words are about greetings, so none of them are used here.

**Where the narrator's words come from**

| What the panel shows | Source |
|---|---|
| The narrator line of a screen (25 of the 49 screens open with one), feedback lines and the closing lines | The supplied script, unchanged (`LINES` in [src/content/segment2.js](src/content/segment2.js)). These were already spoken; now they are also shown. |
| Segment opening on the first screen: welcome, four goals, scene | **Six new lines written for this build** (`n_open_hi`, `n_open_g1`–`g4`, `n_open_story`). The shape is the Module 1 / Segment 1 opening (“…you will learn to do four things”, the list, then the scene). The four goals are the four learning outcomes in the build spec, word for word; the scene line restates the brief (“Monday … the person in charge”). **Not approved copy: needs editorial sign-off.** |
| Text reminder on the 23 screens the script gives no narrator line (walking game, six word cards, eight listening rounds, eight urgency questions) | A sentence the learner has already heard or read, unchanged: the 2.1.1 instruction, or part of the narrator line that introduced the activity (`NARRATION.remind`). Shown as text only; nothing new is spoken on these screens. `npm run validate` fails if a reminder stops matching its source. |
| “Stage complete” and “Next: *stage name*” on the last screen of a stage | Interface microcopy (`NARRATION.stageDone`, `NARRATION.nextStage`) plus the stage title. |

**The narrator's own screen (segment opening and every stage opening)**

Added on 28 December 2026; redesigned on 29 December 2026 after a supplied reference picture. The first screen (2.1.1) opens on it:

- She stands in the middle of a plain light screen that fills the whole panel, and speaks. Her lips move with her voice.
- Her words are in a caption at the foot of the screen, one sentence at a time, with the word she is saying highlighted. On the first screen she says the welcome and then the four goals.
- **Skip** (bottom right) goes on at any time. When she has finished it reads **Continue** and takes keyboard focus; her screen stays until it is pressed. It leads to the story picture, where she says the scene line and the person in charge speaks.
- The header shows the stage name, “Stage *n* of 6”, and buttons for this screen: read her words in full, start again, pause / go on, sound on / off, full screen. The captions button is greyed out because her words are always shown here.
- While she is on her own screen the instruction bar, her panel in the dock, the screen arrows and the captions line are not shown.
- It is the first step of screen 2.1.1, not a 50th screen: the screen count, the progress dots and the saved data are unchanged. The same holds for the stage openings below.
- **Her pictures** are in `assets/art/narrator/`: `narrator-talk-body.webm`, a 1122 × 1402 transparent clip of four seconds that loops (her hands move, her head keeps still); `narrator-talk-idle.webp`, one still frame; and `narrator-vest-face.webp`, her mouth shapes and eyelids cut out. The clip is the supplied talking animation (`assets/characters/narrator/talking`, 96 frames at 24 a second) with the mouth of each frame replaced by a shut one, because the mouth in those frames opens and closes without following any recording; the synced shape is drawn on top. The mouth shapes and blinks were drawn by ChatGPT over the supplied face. **The generated mouth shapes and the finished animation need sign-off.**
- **Lip sync.** [src/narrator-figure.js](src/narrator-figure.js) draws her body and, on top, the mouth shape for the sound being spoken, read at the recording's own playing position. The shapes and times are in `src/content/lipsync.js`, made from all 71 narrator recordings by `npm run lipsync` ([tools/lipsync.mjs](tools/lipsync.mjs); needs ffmpeg and `python3 -m pip install pocketsphinx`, on the author's machine only). The same file has the start time of every word, for the highlighted word in the caption, and moves the mouth of her portrait in the dock. **Run it again whenever a narrator recording or its text changes**; `npm run validate` fails until that is done. It works with recorded voices as well as synthetic ones. If a recording cannot be played and the device voice takes over, her lips follow a general talking pattern. Safari cannot show the transparent clip, so there the still picture is the body, with the same lip sync and blinks. With reduced motion only the still frame is shown.
- **Every later stage opens on the same screen** ([src/narrator-board.js](src/narrator-board.js), called from `openScreen` in [src/app.js](src/app.js)). The header shows “Stage 3 of 6” and the stage name, and she says the narrator line the script already gives that stage's first screen:

  | Stage | First screen | Line she says (unchanged from the script) |
  |---|---|---|
  | 2.2 Warning Word Game | 2.2.1 | “Tap each card. Listen to the warning and find out what it means.” |
  | 2.3 Hear it, act on it | 2.3.1 | “You will hear eight warnings. Listen for the important word. Choose the picture that shows what to do.” |
  | 2.4 How urgent is it? | 2.4.1 | “Some warnings are calm. Others tell you to act immediately. Listen carefully and decide how quickly you should act.” |
  | 2.5 Give the right warning | 2.5.1 | “You can also use warning words to keep someone safe. Listen to this example.” |
  | 2.6 Why warnings are short | 2.6.1 | “You have heard and given short warnings. Why are warnings short? Read about a warning used by sailors and pilots.” |

  - **No new words are spoken.** The only added text is “Stage *n* of 6” (`NARRATION.stageKicker`), which the page already announced to screen readers. `npm run validate` fails if a stage's first screen has no narrator line.
  - The opening shows when the learner enters the stage from the home page or from the stage before. It does not show when they come back to the first screen from inside the stage (for example from a word card to the card hub).
  - After **Continue** the first screen starts without saying that line again; her panel in the dock shows it and can replay it. As a result screens 2.3.1 and 2.4.1, which only present that line, are complete as soon as they appear: the learner sees their picture and presses Start. 2.3.1 lists the same three sentences again as steps. Whether those two screens should keep their own wording is an open editorial point.
- The other narrator moments inside a stage keep their own pictures (her desk in 2.1.5, the summaries) with her words in the dock panel. The reference's second narrator layout (narrator beside the stage picture with her words under it, word by word) is not built.

**How the dock panel works**

- The panel shows one line at a time. It shows the screen's first line as soon as the screen opens and follows the voice as each new narrator line is spoken. **Back / Next** step through the lines said so far on this screen (with a count, “2 / 3”; they appear once there is more than one line), the speaker button plays the shown line again, and **Hide** folds the panel into a small “Narrator” button. Hiding is remembered (also a switch in the menu). A hint or note in the feedback bar has a close button (×) that gives the panel its place back; once **Continue** is offered, the bar stays.
- **Audio hook.** The Module 1 / Segment 1 narrator uses recorded audio, so this one does too: a step with a line ID plays `assets/audio/narration/<line ID>.mp3` through the audio manager, with the device voice as the fallback, like every other line. The six new lines have synthetic preview clips made with `node tools/build-assets.mjs --audio=missing`. Text reminders have no voice.
- **Never an assessed warning.** Only lines whose speaker is the narrator reach the panel, and the validator checks that no assessed line is a narrator line. The warnings in Stages 2.3, 2.4 and 2.6.4 are therefore never shown before the answer.
- **Portrait.** A crop of her still frame (`assets/art/narrator/narrator-talk-idle.webp`), so the face in the dock is the figure from her own screen. It talks too: the mouth follows each line she says (`narratorPortrait` in `src/narrator-figure.js`) and she blinks while speaking. With reduced motion it stays still.
- **The dock is in the page flow.** Menu, narrator panel and arrows are one grid row under the stage. The feedback sheet takes the narrator's place while it is up, so the stage does not change size when feedback appears. Captions are a line above that row; with captions on, the line keeps its place when empty. On a desktop window the row ends the one-window layout; on tablets, phones and short windows the page scrolls and the dock stays at the foot of the window as a solid bar, with the narrator's card on one row and her buttons between the menu and the arrows.
- **Captions and the narrator.** While the panel is shown, the narrator's words are in the panel and the captions line carries the other voices. While the panel is hidden, or the feedback sheet has its place, the narrator's words go to the captions line (if captions are on).

## Preview versus production

### Release blockers

1. **Reading passage R-A3 is not approved.** Screen 2.6.1 uses the draft from the build spec and shows a small "Draft reading text – awaiting editorial approval" notice. `READING.approved` is `false` in the content file and `npm run validate` prints this as a release blocker.
2. **All 121 voice files are synthetic** (macOS system voices, pitch and tempo adjusted per speaker and tone). The calm / urgent pairs in Stage 2.4, the tone models in Stage 2.5 and the A / B clips in 2.6.4 need performed human recordings before they can be used to assess listening for urgency. Synthetic speech is not a valid substitute for that judgement.
3. **Artwork is partly AI-generated and none of it is signed off.** The supplied illustration set is used wherever a picture exists (60 manifest entries `supplied`, 13 `derived` from supplied pictures). The 32 action cards in Stage 2.3, the “Watch out” picture and the 2.4.9 start frame were generated with ChatGPT (`generated`) and need the same review as any new art, including whether AI-generated pictures are acceptable for this course. See [Artwork status](#artwork-status). I have not been told that the supplied set is approved final art, so nothing is marked `final`.
4. **The eight ambience loops are generated noise beds**, not recorded locations.
5. **The testing menu must be removed.** `dev-menu/` adds a page-jump menu in the top-left corner that shows screen IDs, which learners must not see. Delete the folder and the line marked `DEV MENU` in `index.html` (see [Testing menu](#testing-menu-dev-menu)). `npm run validate` prints a reminder while it is there.

### Artwork status

The illustrations come from the shared Drive folder `Assets/` (40 scenes at 1672 × 941, 24 square cards at 1254 × 1254, all PNG). `tools/import-art.mjs` converts them to WebP and writes `assets/art/index.json`, which lists every source file and where it went. The folder's `Videos/` subfolder was empty, and three scene files were exact duplicates ("Copy of …") and were skipped.

| Where | What is shown |
|---|---|
| Narrator's own screens (2.1.1 and every stage opening) and the dock portrait | The supplied narrator drawing, animated: mouth shapes and blinks generated with ChatGPT (see [Narrator and bottom dock](#narrator-and-bottom-dock)) |
| 2.1.1, 2.1.4, 2.1.5, 2.6.5 | Supplied scenes, cross-faded between the supplied key frames |
| 2.1.2 walking game | A 3D corridor drawn with three.js in the colours of the supplied corridor picture, with the supplied hands-and-box picture and the colleague cut out of the supplied frames: see below |
| 2.1.3 replay | Supplied overhead map with a moving marker and labels drawn over it |
| 2.2 vocabulary cards | **Card fronts** (hub 2.2.1, say round 2.2.8, summary 2.2.10, My Words) show the six supplied word icons: red raised palm, eye, caution triangle, flame, worker calling for help, boot on a marked step. Each sits on a tinted disc drawn in code. **Card backs:** "Watch out" uses a picture generated with ChatGPT. The other six backs (Stop, Careful, Fire, Help, Mind the step, Mind your head) are **supplied Stage 2.3 / 2.4 scenes, shown whole**, because no vocabulary pictures were supplied |
| 2.3 situations | Eight supplied scenes. Action cards: 32 pictures generated with ChatGPT, each with the place of its round as background |
| 2.4 urgency | Supplied start and outcome frames for every pair; supplied pictures on the A / B / C options and the three clue cards |
| 2.5 speaking | Supplied scenes; 2.5.1 sets the example words inside the empty speech bubble drawn in the picture |
| 2.6 reading | Supplied boat picture, reason icons, trolley card and Listen / Understand / Act icons |

**The walking game (2.1.2)** is a 3D scene drawn with three.js (`src/components/walk3d.js`).

- The corridor is real geometry modelled on the supplied picture: window bays with the grounds outside, steel frames, pendant lamps, bollards, and a side passage on the right with the striped corner guard. Holding the button moves the camera down it at walking speed with a small step bob, so walls, lamps and bollards pass by with true perspective.
- The side passage is placed for each attempt so that the trolley appears the specified 3.4 m ahead, whatever the random trigger time.
- The trolley is a 3D object (deck, wheels that turn, three boxes) that rolls out of the passage and brakes. The colleague pushing it is a cut-out from the supplied frames.
- The learner's hands holding the box are the separately supplied transparent picture (`assets/art/supplied/hands_box.png`), fixed in front of the camera inside the scene.
- **Both endings stay in the 3D scene.** After a safe stop the trolley rolls to its stopping place, the colleague changes to his "thumbs up" pose (cut from the supplied safe-ending frame), the learner lowers the box and the camera turns towards him. After a near miss the trolley brakes hard just ahead and rocks, its load shifts forward, and the camera flinches back; the colleague keeps his raised-hand pose. The trolley never reaches the learner in either ending.
- **The corridor is my 3D reconstruction, not supplied artwork.** It follows the picture's layout and colours but an illustrator has not seen it.
- Timing, distances and outcomes are unchanged: they live in `walk.js`, and the 3D view only draws them.
- **Fallback.** With reduced motion on, on a browser without WebGL, or with `?walk=2d`, the activity runs on flat layers cut from the supplied corridor pictures instead (clean corridor, trolley) with the same supplied hands picture, and ends on the supplied "safe" or "near miss" frame. The cut-outs are automatic and slightly rough in places.
- The two colleague cut-outs are also automatic. They hold up at game size but are not clean enough for close-up use: the trouser hems and the handle below his hand are patched.

**Generated with ChatGPT (28 and 29 December 2026), awaiting sign-off:**

- 32 action cards in Stage 2.3 (2.3.2 – 2.3.9, four each), in `assets/art/generated/`, 1152 × 768. Each shows the action in the place of its round, made from that round's supplied scene and the earlier card on a plain background. The eight supplied market and fire cards (`assets/art/cards/c233_*`, `c235_*`) are kept but no longer shown.
- The start frame of 2.4.9, `u_cable_start.webp`: the supplied corridor without the cable, so the picture is shown whole without giving the answer away.
- The “Watch out / Look out” picture (2.2.3 and the matching game 2.2.9), `assets/art/generated/v_watchout.webp`, made on 29 December 2026 from the supplied market scene and market card. The supplied card has a plain purple background and looked cut off beside the full scenes of the other words.

**Still needed from the illustrator** (also listed under `artMissing` in `assets/manifest.json`):

- Vocabulary pictures for Stop, Careful, Fire, Help, Mind the step and Mind your head, if the Stage 2.3 / 2.4 scenes are not acceptable.
- Outcome frames for 2.5.2 (hot pan), 2.5.3 (open drain) and 2.5.4 (wet floor). Those screens currently stay on the single supplied picture.
- Clean transparent cut-outs of the colleague, whole figure, in three poses (pushing with a raised hand, thumbs up, and a relieved pose for after a near miss), to replace the automatic cut-outs. The supplied near-miss frame shows him head-on behind the trolley, which does not fit a trolley coming from the side, so the near-miss ending reuses the raised-hand pose.

**Reference images.** The three reference images named in the build spec are still not in `references/`, so the supplied set has not been compared with them:

| File | Status |
|---|---|
| `references/image(1).webp` | missing |
| `references/Workplace Safety Moments: Six-Panel Storyboard.png` | missing |
| `references/Workplace Safety: Six-Panel Warning Storyboard.png` | missing |

Also not supplied: the Segment 1 environments and character art, and any LMS contract.

### Other items that need a decision or sign-off

- **Near-miss tuning (2.1.2).** Walking speed 1.25 m/s, trigger after a random 3–6 s of cumulative walking, 1.8 s response window, trolley appears 3.4 m ahead, and it always stops at least 2.2 m away. These values are in the `walk` block of screen 2.1.2 and need confirmation.
- **Replay rules.** Stage 2.3 follows the spec exactly (no replay before the first answer, one replay after). The spec does not limit replays in Stage 2.4 or 2.6.4, so I allowed the learner to replay those freely once the clip has played. Say if you want them limited too.
- **Recording limits.** 15 s for 2.1.4 (as specified) and the vocabulary rounds; 20 s for 2.1.3 and Stage 2.5.
- **Transcript-support mode** (Menu → settings) lets a learner show the words before answering a listening question. Any round where it is used is saved as `supported: true, unaided: false`.
- **The narrator's animation is partly AI-generated.** The drawing was supplied; the mouth shapes and blinks were generated from it on 28 December 2026 and have not been signed off. When the approved voice recordings arrive, run `npm run lipsync` so her lips match them.
- **The six narrator opening lines are new copy** (see [Narrator and bottom dock](#narrator-and-bottom-dock)). They are spoken and shown on the first screen and have not been reviewed by anyone. If they are not wanted, remove `opening: true` from screen 2.1.1 in the content file and the screen starts with the person in charge, as before.
- **Interface microcopy that is not in the curriculum script** needs editorial review. It lives in the `UI` object and stage `blurb` fields in `src/content/segment2.js`, plus short control labels and hints inside the components (for example "Hold to Walk", "Tap the picture that shows what to do.", "Listen again", "Replay used", "Choose A", "Read again", "Saved to My Words"). No curriculum line, option or feedback sentence was changed.
- **Segment 3 is not in this package.** The last screen's button reads "Continue to Segment 3", emits the completion callback and then shows a clear end state.

## Replacing content and assets

### Approved reading text

In `src/content/segment2.js`, replace `READING.text` (an array of paragraphs) and set `approved: true`. The draft notice disappears. Then record or regenerate the read-aloud file `assets/audio/narration/s261_passage.mp3` and run `npm run assets`.

### Voice recordings

Each spoken line has an ID in `LINES` and a file at `assets/audio/<dir>/<id>.mp3` (see `assets/manifest.json` for the exact path, transcript, speaker and tone).

1. Save the final recording over the preview file, same name.
2. Add the ID to `FINAL_AUDIO` in `tools/build-assets.mjs`.
3. Run `npm run assets`, then `npm run validate`.

Do not run `npm run assets:audio` after that unless you want preview files regenerated; it overwrites every file not listed in `FINAL_AUDIO`.

To change the words of a line, edit its `text` in `LINES`. Screens read the text from there for captions, transcripts and feedback, so there is only one place to change.

### Artwork

To update the supplied pictures, download the Drive `Assets/` folder and run the importer. Two sets of pictures are not in the Drive folder and are read from `assets/art/supplied/` instead. Replace the file there first, keeping its name, then run the importer:

- `hands_box.png`: the learner's hands holding the box (transparent PNG).
- `words/stop.png`, `look-out.png`, `careful.png`, `fire.png`, `help.png`, `mind-your-step.png`: the six word icons (transparent, square PNG). The importer trims the empty margin and writes 512 px WebP files to `assets/art/words/`. If one of these is missing, that card falls back to an icon drawn in code (`src/art/icons.js`).

```bash
node tools/import-art.mjs "/path/to/Assets"   # needs ffmpeg and cwebp on the PATH
npm run assets && npm run validate
```

The importer matches files by name (the table is at the top of the script), so a renamed or new file must be added there. It also rebuilds the walking-game layers.

Each screen's picture is a scene spec in `src/content/scenes.js`:

- **Replacing a generated card with a supplied one:** add the file to the importer's card table, then change the spec from `made('…')` to `card('<output id>')` (square cards are shown whole with their own edge colour at the sides).
- **Replacing a generated card with another generated one:** convert the 3:2 picture with `cwebp -q 82 -resize 1152 768 new.png -o assets/art/generated/<id>.webp`. The importer does not touch this folder.
- **A scene with several key frames:** `frames: { start: S('…'), calm: S('…') }`. Components cross-fade between frames with `scene.show('<name>')`.
- **No crops:** every picture is shown whole. Do not set `view` on a spec, and give a new picture box the shape of its picture (scenes 16:9, action cards 3:2). The layout audit reports `cropped` when a frame cuts a picture.
- **Speaker badge:** `voice: { <speaker>: [x, y] }` places the small "speaking" badge next to a character's head.

Supplied pictures are flat, so characters are not re-posed; movement comes from cross-fades between key frames. The replay map is assembled in `replay.js`. The walking game's 3D scene is built in code in `walk3d.js`: colours are in `PAL` and sizes (bay length, corridor width, passage width) are constants at the top of the file.

`tools/art-preview.html?mode=scenes` (served at `/tools/art-preview.html?mode=scenes`) shows every scene spec on one page.

## LMS integration

No LMS contract was available, so `src/engine/lms.js` emits four callbacks in three ways at once. Replace the body of `emit()` when the real contract is known.

| Callback | When | Payload |
|---|---|---|
| `onScreenComplete` | first completion of each screen ID | `{ id, result }` |
| `onVocabularySave` | 2.2.10, once | `{ entries }` (six words) |
| `onNotesSave` | 2.4.8, once | `{ note }` (three clue IDs) |
| `onSegmentComplete` | Continue on 2.6.5, exactly once (kept across reloads) | `{ summary }` |

Delivery: a DOM event `watchout:<name>` on `window`; a call to `window.WatchOutHost.<name>(detail)` if the host page defines it; and `postMessage({ source: 'm2s2-watch-out', event, detail })` to a parent frame.

`window.__watchOut` exposes the store, audio manager and router for host pages and the test suite.

## Debug mode

`?debug=1` unlocks every screen, adds a "Jump to…" list to the menu and accepts `&screen=2.4.3` to open a screen directly (and `&trigger=3` to fix the trolley timing). Learners never see these controls without the query string.

### Testing menu (`dev-menu/`)

A hamburger button in the top-left corner that lists Home and all 49 screens by stage, for testers. **Testing only: it is not part of the learner's build.**

- **Use:** open the menu and pick a page. The page on show is highlighted and its ID is on the button. The menu closes when you pick a page, click outside it, press Escape or press the button again; a click outside does not press what is under it.
- **Locked pages:** the first jump reloads the page with `?debug=1`, which unlocks every screen; after that, jumps happen in place and the address follows the page, so a browser refresh returns to the page being tested. Jumping marks nothing complete, but it does move the saved resume point to the page you jumped to, and anything you finish while testing is saved as usual (menu → Start again clears it).
- **Where it sits:** on a desktop window it is a tab on the dark frame. On tablets, phones and short windows it has a 30 px strip of its own above the page, so those layouts sit 30 px lower than a learner will see them. Add `?devmenu=0` to look at a page without it.
- **Automated tests** (`npm test`, `npm run audit`) run without the menu, because they test the learner's build. `node dev-menu/check.mjs` checks the menu itself.
- **Remove it:** delete the `dev-menu/` folder and the one line marked `DEV MENU` in `index.html`. Nothing in `src/` refers to it. Then delete this section and release blocker 5.

## Known limits

- Tested in one browser only (see above).
- Sizes were matched to the reference at 1440 × 900. On larger windows the reference enlarges some text twice (by window width and by its zoom); this app enlarges text once, so on a 1920 × 1080 window body text here is somewhat smaller than on the reference. This was kept on purpose after the text was reported as too big.
- The layout audit (`npm run audit`) was run at 1440 × 900, 1280 × 720, 768 × 1024 and 375 × 667 after the narrator and dock were added. The dock takes about 80 px of height, so on a short desktop window a few dense screens are drawn smaller to keep everything in one window: at 1280 × 720 the Stage 2.3 summary (2.3.10) and reading question 2.6.2 are drawn at 88 % and 2.6.3 at 84 %; every other screen is at full size. On shorter desktop windows screens are drawn smaller still (down to 70 %) before the stage starts to scroll. At 768 × 1024 and 375 × 667 the page scrolls on purpose and the dock stays at the foot of the window. 1366 × 768 and 1920 × 1080 were covered by the `layout` suite's simpler scan, not by the audit. Other window shapes, browser zoom levels and real projectors were not checked.
- The narrator figure was run in headless Chrome only. Safari takes a different path (the still picture with moving lips instead of the transparent video) that was not run.
- The narrator panel was checked by script and in screenshots only. Nobody has heard the six new opening clips, and the panel was not tried with a screen reader or on a real phone.
- The reference site was copied by measurement, not from its source design files. Sizes are close to it but were not compared pixel by pixel, and the reference was measured at 1440 × 900 only (its phone and tablet layouts were not looked at).
- The 3D walking game needs WebGL. It was run in desktop Chrome only; frame rate on phones and older laptops has not been measured. Without WebGL the flat version is used automatically.
- The supplied pictures show different lead characters from scene to scene (for example the learner's hands in 2.1.2, a man in Stage 2.4, a woman in Stage 2.3). I used them as supplied and did not try to reconcile them.
- The six word icons arrived as a separate folder (`warning-images/`) with no note on where to use them; I placed them on the vocabulary card fronts because the six file names match the six words. They are drawn in a bolder, sticker-like style than the Drive scenes, and the worker on the Help icon (hard hat, blue overalls) is not one of the scene characters. Nobody has confirmed the placement or the style match.
- Dragging the reason cards (2.6.3) uses HTML drag and drop, which works with a mouse. On touch screens and keyboards the same cards are placed and removed by tapping or pressing Enter / Space.
- Speech-synthesis fallback cannot reproduce the calm / urgent contrast reliably; it only varies rate and pitch.
- Screen-reader behaviour (labels, live announcements, focus order) is implemented but has not been checked with an actual screen reader.
# Module-2-segment-2
