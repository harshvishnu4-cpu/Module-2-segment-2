# Module 2 / Segment 2 — Watch Out!

An interactive HTML learning experience: 49 screens in six stages (2.1 – 2.6), played as one continuous lesson. The learner carries a box through a workplace, hears a warning, learns six warning words, listens for them in noisy places, judges urgency from the voice, gives warnings aloud and reads why warnings are short.

**This is a playable preview build.** All artwork is placeholder art drawn in code, all voices are synthetic, and the reading passage is an unapproved draft. See [Preview versus production](#preview-versus-production) before any release.

## Run it

Requires Node.js 18 or newer. Nothing else is needed to play the lesson: no build step, no CDN, no keys, no network access at runtime.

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
| `npm run assets` | Rewrites `assets/manifest.json` from the content file |
| `npm run assets:audio` | Regenerates the preview audio (macOS only: uses `say` and `ffmpeg`) |

The browser smoke tests play audio in real time, so the full run takes about 15 minutes. Run a single suite with `node tools/smoke-test.mjs --only=walk` (suites: `linear`, `walk`, `mic`, `gate`, `layout`, `access`); add `--shots=<folder>` to save screenshots.

## Browser support

| Browser | Status |
|---|---|
| Google Chrome 159 (macOS, headless) | Tested: see [QA.md](QA.md) |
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
index.html                 shell (roadmap home, stage view, feedback sheet, menu)
src/app.js                 router, screen lifecycle, menu, captions, sound gate
src/styles.css             design system (layout, type and spacing follow the reference site)
src/content/segment2.js    SINGLE SOURCE OF TRUTH: 49 screen records, every spoken line,
                           options, answer keys, feedback, the reading passage, UI microcopy
src/content/scenes.js      scene specifications (background + character + prop layers)
src/components/            one component per screen type (story, walk, speak, listen, …)
src/engine/                state, audio, recording, scene animation, LMS adapter
src/art/                   preview art drawn in code (characters, props, backgrounds, icons)
assets/audio/              preview voice files and ambience loops
assets/manifest.json       every audio and art asset with its status (final / preview / missing)
references/                expected location of the three art reference images (empty)
tools/                     server, asset builder, validator, smoke tests, art contact sheet
QA.md                      what was tested, results and limits
```

The visual design (dark navy frame, light rounded panel, Outfit typeface, roadmap home page, stage header with progress dots, instruction bar, option cards, bottom feedback sheet, floating buttons) follows `segment-5-reading.vercel.app`. The Outfit font file is bundled locally under the SIL Open Font License.

## Preview versus production

### Release blockers

1. **Reading passage R-A3 is not approved.** Screen 2.6.1 uses the draft from the build spec and shows a small "Draft reading text – awaiting editorial approval" notice. `READING.approved` is `false` in the content file and `npm run validate` prints this as a release blocker.
2. **All 115 voice files are synthetic** (macOS system voices, pitch and tempo adjusted per speaker and tone). The calm / urgent pairs in Stage 2.4, the tone models in Stage 2.5 and the A / B clips in 2.6.4 need performed human recordings before they can be used to assess listening for urgency. Synthetic speech is not a valid substitute for that judgement.
3. **All artwork is placeholder art drawn in code** (97 items in the manifest, all `preview`). It keeps characters, clothing and locations consistent across screens, but it is not the 3D illustration style the spec calls for.
4. **The eight ambience loops are generated noise beds**, not recorded locations.

### Missing-media report

The three art reference images named in the spec were not supplied. They are expected at:

| File | Status |
|---|---|
| `references/image(1).webp` | missing |
| `references/Workplace Safety Moments: Six-Panel Storyboard.png` | missing |
| `references/Workplace Safety: Six-Panel Warning Storyboard.png` | missing |

Because they were missing, the character and scene designs here are my own neutral placeholders (no copied characters, no logos) and have not been matched to the intended look. `assets/manifest.json` lists every asset with its status; `npm run validate` reprints the missing references.

Also not supplied: the Segment 1 environments and character art, and any LMS contract.

### Other items that need a decision or sign-off

- **Near-miss tuning (2.1.2).** Walking speed 1.25 m/s, trigger after a random 3–6 s of cumulative walking, 1.8 s response window, trolley appears 3.4 m ahead, and it always stops at least 2.2 m away. These values are in the `walk` block of screen 2.1.2 and need confirmation.
- **Replay rules.** Stage 2.3 follows the spec exactly (no replay before the first answer, one replay after). The spec does not limit replays in Stage 2.4 or 2.6.4, so I allowed the learner to replay those freely once the clip has played. Say if you want them limited too.
- **Recording limits.** 15 s for 2.1.4 (as specified) and the vocabulary rounds; 20 s for 2.1.3 and Stage 2.5.
- **Transcript-support mode** (Menu → settings) lets a learner show the words before answering a listening question. Any round where it is used is saved as `supported: true, unaided: false`.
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

Scenes are layered: one background plus separately animated characters and props, on a 1920 × 1080 canvas (`src/content/scenes.js`).

- **Background:** add `bgImage: 'assets/backgrounds/<file>.webp'` to a scene spec. It replaces the code-drawn background.
- **Character or prop:** replace a layer's `fig` / `prop` with `img: 'assets/characters/<file>.webp', w: <px>, h: <px>`. The image is anchored at its bottom centre, like the drawn figures.
- **Action cards and vocabulary cards** (`a_*`, `v_*`) are scene specs too; the simplest replacement is a single `bgImage` with no layers.

Bitmap characters cannot be re-posed by the animation rig, so screens that animate a character (walking, bending, stepping aside) need either one image per key pose or a rigged replacement. The first-person corridor (2.1.2) and the overhead replay (2.1.3) are drawn procedurally in `src/components/walk.js` and `replay.js`.

`tools/art-preview.html` (served at `/tools/art-preview.html`) shows every character, pose and scene on one page for art review.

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

## Known limits

- Tested in one browser only (see above).
- Dragging the reason cards (2.6.3) uses HTML drag and drop, which works with a mouse. On touch screens and keyboards the same cards are placed and removed by tapping or pressing Enter / Space.
- Speech-synthesis fallback cannot reproduce the calm / urgent contrast reliably; it only varies rate and pitch.
- Screen-reader behaviour (labels, live announcements, focus order) is implemented but has not been checked with an actual screen reader.
