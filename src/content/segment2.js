// Module 2 / Segment 2 — Watch Out!   SINGLE SOURCE OF TRUTH for curriculum content.
// Every spoken line, option, correct key and feedback string lives here and is
// referenced by stable ID from the components. Do not copy scripts into components.

export const SEGMENT = {
  id: 'm2s2', module: 'Module 2', segmentLabel: 'Segment 2', title: 'Watch Out!',
  storyTime: 'Monday, 9:45 AM', nextSegment: 'Segment 3', nextSegmentAvailable: false
};

// ---------------------------------------------------------------------------
// Spoken lines. dir = assets/audio/<dir>/<id>.mp3 ; tone drives preview synthesis.
// assess:true lines are never captioned or shown before the first response.
// ---------------------------------------------------------------------------
const L = (speaker, tone, text, dir = 'narration', extra = {}) => ({ speaker, tone, text, dir, ...extra });
export const LINES = {
  // Segment opening, spoken by the narrator on the first screen. NEW LINES, not in the supplied script: they follow
  // the opening of Module 1 / Segment 1 (welcome, "you will learn to do four things", the goals, the scene) and
  // take the four goals from this segment's learning outcomes. Awaiting editorial sign-off (see README).
  n_open_hi: L('narrator', 'warm', 'Welcome to Segment 2, Watch Out! In this segment, you will learn to do four things.'),
  n_open_g1: L('narrator', 'neutral', 'Understand and say safety words.'),
  n_open_g2: L('narrator', 'neutral', 'Catch a called-out warning, even in noise, and act.'),
  n_open_g3: L('narrator', 'neutral', 'Judge urgency from tone, repetition and word choice.'),
  n_open_g4: L('narrator', 'neutral', 'Understand why the important word and tone come before the rest.'),
  n_open_story: L('narrator', 'neutral', 'It is Monday morning, your first day. Listen to the person in charge.'),
  // Stage 2.1
  s211_pic: L('pic', 'neutral', 'Please take this box of supplies to your desk.'),
  s212_warn: L('trolley', 'urgent', 'Watch out! Stop!', 'warnings'),
  s212_safe: L('trolley', 'neutral', 'Thanks for stopping!'),
  s212_near: L('trolley', 'concerned', 'That was close.'),
  s213_nar: L('narrator', 'neutral', 'Think about the warning you heard. Which word or phrase told you to stop?'),
  s213_model_a: L('model', 'neutral', 'I heard the word ‘Stop’.', 'models'),
  s213_model_b: L('model', 'neutral', 'The words ‘Watch out’ made me stop.', 'models'),
  s213_fb: L('narrator', 'neutral', 'You did not need the whole sentence. One short warning was enough.'),
  s214_col: L('trolley', 'concerned', 'Sorry! Are you all right?'),
  s214_nar: L('narrator', 'neutral', 'Reply politely.'),
  s214_model: L('model', 'neutral', 'Yes, I am fine. Thank you.', 'models'),
  s215_nar: L('narrator', 'neutral', 'You heard the word ‘Stop’ and knew what to do. Let us learn some more warning words.'),
  // Stage 2.2
  s221_nar: L('narrator', 'neutral', 'Tap each card. Listen to the warning and find out what it means.'),
  w_stop: L('voiceM1', 'urgent', 'Stop!', 'warnings'),
  w_watchout: L('voiceM2', 'urgent', 'Watch out!', 'warnings'),
  w_lookout: L('voiceF1', 'urgent', 'Look out!', 'warnings'),
  w_careful: L('voiceF1', 'firm', 'Careful!', 'warnings'),
  w_fire: L('voiceM1', 'urgent', 'Fire!', 'warnings'),
  w_help: L('voiceF2', 'urgent', 'Help!', 'warnings'),
  w_mindstep: L('voiceM2', 'firm', 'Mind the step.', 'warnings'),
  w_mindhead: L('voiceF2', 'firm', 'Mind your head.', 'warnings'),
  s228_nar: L('narrator', 'neutral', 'Listen to the word. Now say it clearly.'),
  s228_fb: L('narrator', 'neutral', 'Listen to your recording and compare it with the example.'),
  s229_nar: L('narrator', 'neutral', 'Listen to the warning. Tap the picture that shows what to do.'),
  s229_ok_stop: L('narrator', 'warm', 'That is right! ‘Stop’ means do not move forward.'),
  s229_ok_watchout: L('narrator', 'warm', 'That is right! ‘Watch out’ means notice the danger and move to safety.'),
  s229_ok_careful: L('narrator', 'warm', 'That is right! ‘Careful’ means slow down and pay attention.'),
  s229_ok_fire: L('narrator', 'warm', 'That is right! ‘Fire’ means leave safely using a safe exit.'),
  s229_ok_help: L('narrator', 'warm', 'That is right! ‘Help’ means someone needs assistance.'),
  s229_ok_mind: L('narrator', 'warm', 'That is right! ‘Mind’ means pay attention to something that could hurt you.'),
  s229_no: L('narrator', 'neutral', 'Listen again and think about what the word means.'),
  s2210_nar: L('narrator', 'warm', 'You now know six common warning words. Let us see if you can hear them in noisy places.'),
  // Stage 2.3
  s231_nar: L('narrator', 'neutral', 'You will hear eight warnings. Listen for the important word. Choose the picture that shows what to do.'),
  s232_warn: L('voiceM1', 'urgent', 'Stop! Car!', 'warnings', { assess: true }),
  s232_ok: L('narrator', 'warm', 'Yes! ‘Stop’ tells you not to move forward.'),
  s232_no: L('narrator', 'neutral', 'Listen for the word ‘Stop’.'),
  s233_warn: L('voiceF1', 'urgent', 'Watch out! The cart!', 'warnings', { assess: true }),
  s233_ok: L('narrator', 'warm', 'Yes! Move away from the danger.'),
  s233_no: L('narrator', 'neutral', 'Listen again. What does ‘Watch out’ tell you?'),
  s234_warn: L('voiceF2', 'firm', 'Careful! The pan is hot!', 'warnings', { assess: true }),
  s234_ok: L('narrator', 'warm', 'Good! Keep your hand away from the hot pan.'),
  s234_no: L('narrator', 'neutral', 'Listen for ‘Careful’.'),
  s235_warn: L('voiceM2', 'urgent', 'Fire! Everybody out!', 'warnings', { assess: true }),
  s235_ok: L('narrator', 'warm', 'Yes! Leave the area safely.'),
  s235_no: L('narrator', 'neutral', 'Listen again. The word ‘Fire’ tells you there is danger.'),
  s236_warn: L('voiceF1', 'firm', 'Mind your head!', 'warnings', { assess: true }),
  s236_ok: L('narrator', 'warm', 'Yes! Bend down to protect your head.'),
  s236_no: L('narrator', 'neutral', 'Listen for the word ‘Head’.'),
  s237_warn: L('voiceM1', 'urgent', 'Help! Over here!', 'warnings', { assess: true }),
  s237_ok: L('narrator', 'warm', 'Yes! Someone needs help.'),
  s237_no: L('narrator', 'neutral', 'Listen again. Which word tells you someone needs assistance?'),
  s238_warn: L('voiceF2', 'firm', 'Mind the step!', 'warnings', { assess: true }),
  s238_ok: L('narrator', 'warm', 'Yes! Look at the step before moving.'),
  s238_no: L('narrator', 'neutral', 'Listen for the word ‘Step’.'),
  s239_warn: L('voiceM2', 'urgent', 'Look out! Falling boxes!', 'warnings', { assess: true }),
  s239_ok: L('narrator', 'warm', 'Good! Move away from the falling boxes.'),
  s239_no: L('narrator', 'neutral', 'Listen again. ‘Look out’ warns you about danger.'),
  s2310_nar: L('narrator', 'warm', 'You heard warnings in different places. You did not need to hear every word to know what to do.'),
  // Stage 2.4 (file IDs carry calm / urgent so pairs never collide)
  s241_nar: L('narrator', 'neutral', 'Some warnings are calm. Others tell you to act immediately. Listen carefully and decide how quickly you should act.'),
  s242_careful_calm: L('voiceF1', 'calm', 'Careful, the floor is a bit wet.', 'warnings', { assess: true }),
  s242_fb: L('narrator', 'neutral', 'The warning was calm. Walk carefully.'),
  s243_careful_urgent: L('voiceF1', 'urgentRepeat', 'Careful! CAREFUL! Wet floor!', 'warnings', { assess: true }),
  s243_fb: L('narrator', 'neutral', 'The word was repeated loudly. You need to act now.'),
  s244_mindstep_calm: L('voiceF2', 'calm', 'Mind the step.', 'warnings', { assess: true }),
  s244_fb: L('narrator', 'neutral', 'It was a calm reminder. Pay attention to the step.'),
  s245_mindhead_urgent: L('voiceF2', 'urgentRepeat', 'Mind your head! MIND YOUR HEAD!', 'warnings', { assess: true }),
  s245_fb: L('narrator', 'neutral', 'The warning was sharp and repeated. Act immediately.'),
  s246_firedrill_calm: L('announcer', 'calm', 'There is a fire drill at 3 PM today.', 'warnings', { assess: true }),
  s246_fb: L('narrator', 'neutral', 'The fire drill is later today. There is no immediate danger.'),
  s247_fire_urgent: L('voiceM2', 'urgentRepeat', 'Fire! Fire! Everybody out, now!', 'warnings', { assess: true }),
  s247_fb: L('narrator', 'neutral', 'The word ‘Fire’ was repeated. ‘Now’ tells you to act immediately.'),
  s248_nar: L('narrator', 'neutral', 'Listen for three clues: a loud or sharp voice, words said again and strong words such as ‘Stop’ or ‘Now’.'),
  clue_tone: L('voiceM1', 'urgent', 'Stop!', 'models'),
  clue_repeat: L('voiceM1', 'urgentRepeat', 'Stop! Stop!', 'models'),
  clue_strong: L('voiceM1', 'urgent', 'Now!', 'models'),
  s249_cable_calm: L('voiceM2', 'calm', 'Watch the cable there.', 'warnings', { assess: true }),
  s249_fb: L('narrator', 'neutral', 'The warning was calm, but you still need to avoid the cable.'),
  s2410_shelf_urgent: L('voiceM1', 'urgentRepeat', 'Stop! Stop! The shelf is falling!', 'warnings', { assess: true }),
  s2410_fb: L('narrator', 'neutral', 'The word ‘Stop’ was loud and repeated. You need to act now.'),
  // Stage 2.5
  s251_nar: L('narrator', 'neutral', 'You can also use warning words to keep someone safe. Listen to this example.'),
  s251_model: L('model', 'firm', 'Careful! Glass!', 'models'),
  s252_nar: L('narrator', 'neutral', 'Someone is about to touch a hot pan. Warn them.'),
  s252_model: L('model', 'firm', 'Careful! Hot pan!', 'models'),
  s253_nar: L('narrator', 'neutral', 'The person has not seen the open drain. Warn them.'),
  s253_model: L('model', 'urgent', 'Watch out! Open drain!', 'models'),
  s254_nar: L('narrator', 'neutral', 'The floor is slightly wet. How would you warn your colleague?'),
  s254_model_calm: L('model', 'calm', 'Careful, the floor is a bit wet.', 'models'),
  s254_calm_fb: L('pantry', 'warm', 'Oh, thank you. I will walk carefully.'),
  s254_urgent_fb: L('narrator', 'neutral', 'A calm warning is enough here.'),
  s255_nar: L('narrator', 'neutral', 'A heavy box is about to fall. Warn your colleague.'),
  s255_model_urgent: L('model', 'urgent', 'Watch out! Box! Move!', 'models'),
  s255_fb: L('narrator', 'neutral', 'Use a short, clear and urgent warning when there is immediate danger.'),
  s256_col: L('trolley', 'firm', 'Tell those two: the corridor floor is wet near the store room!'),
  s256_nar: L('narrator', 'neutral', 'Pass the warning on.'),
  s256_model: L('model', 'firm', 'Careful! The floor is wet near the store room.', 'models'),
  s257_nar: L('narrator', 'neutral', 'Your friend is looking at their phone. A scooter is coming from behind. Warn your friend.'),
  s257_model: L('model', 'urgent', 'Watch out! Step back!', 'models'),
  s258_friend: L('friend', 'neutral', 'Why did you shout?'),
  s258_nar: L('narrator', 'neutral', 'Explain why you shouted.'),
  s258_model: L('model', 'neutral', 'Sorry for shouting. A scooter was coming towards you.', 'models'),
  s259_nar: L('narrator', 'neutral', 'Use a calm voice for a small risk. When there is immediate danger, give a clear and urgent warning.'),
  // Stage 2.6
  s261_nar: L('narrator', 'neutral', 'You have heard and given short warnings. Why are warnings short? Read about a warning used by sailors and pilots.'),
  s261_passage: L('narrator', 'reading', '', 'narration', { fromPassage: true }),
  s262_nar: L('narrator', 'neutral', 'Why is a short warning useful when there is danger?'),
  s262_ok: L('narrator', 'warm', 'Yes! A short warning helps people act quickly.'),
  s262_no: L('narrator', 'neutral', 'Think about how little time people have in danger.'),
  s263_nar: L('narrator', 'neutral', 'Choose the three reasons why sailors and pilots use one short warning word.'),
  s263_ok: L('narrator', 'warm', 'Short warnings are quick, clear and easy to recognise.'),
  s263_no: L('narrator', 'neutral', 'Read the passage again and look for the reasons.'),
  s264_nar: L('narrator', 'neutral', 'Which warning helps you act sooner?'),
  s264_a: L('trolley', 'urgent', 'Stop! A trolley is coming!', 'warnings', { assess: true }),
  s264_b: L('trolley', 'calm', 'There is a trolley coming towards you, so please stop.', 'warnings', { assess: true }),
  s264_fb: L('narrator', 'warm', 'The important word comes first. You know what to do immediately.'),
  s265_nar: L('narrator', 'warm', 'Listen for the important word. Notice the tone. Take the right action.'),
  s265_pic: L('pic', 'warm', 'Thanks for bringing the supplies. Now I have your first real task.')
};

// R-A3 reading passage. NOT APPROVED — playable draft only (release blocker).
// Replace `text` with the approved passage and set approved:true.
export const READING = {
  id: 'R-A3', title: 'Why One Word Can Save a Ship', approved: false,
  prediction: 'Why do you think sailors and pilots use one short warning word?',
  bubble: 'Mayday, Mayday, Mayday.',
  text: [
    'When a ship or an aircraft is in serious danger, the people on board may need help very quickly. They may not have time to explain everything at first. Sailors and pilots use the word Mayday to signal a distress emergency over the radio. It is a short word which can be recognised internationally.',
    'The radio may be noisy or the voice may be difficult to hear. A familiar, clear word helps listeners recognise the emergency. Repeating the word helps draw their attention.',
    'Once the important warning has been heard, there can be time to give more information about the danger, the location and the help needed. In the same way, at work or on the road, saying the important warning word first can help someone react quickly.'
  ]
};
LINES.s261_passage.text = READING.text.join(' ');

// Six vocabulary entries (stable word IDs). Each is opened by its own screen ID.
export const WORDS = [
  { id: 'stop', screenId: '2.2.2', word: 'STOP', say: 'Stop', pictogram: 'palm', audio: ['w_stop'], back: ['v_stop'], meaning: 'STOP – Do not move forward.', okLine: 's229_ok_stop', matchAudio: 'w_stop', matchCard: 'v_stop' },
  { id: 'watchout', screenId: '2.2.3', word: 'WATCH OUT / LOOK OUT', say: 'Watch out / Look out', pictogram: 'eye', audio: ['w_watchout', 'w_lookout'], back: ['v_watchout'], meaning: 'WATCH OUT / LOOK OUT – Notice the danger and move to safety.', okLine: 's229_ok_watchout', matchAudio: 'w_watchout', matchCard: 'v_watchout' },
  { id: 'careful', screenId: '2.2.4', word: 'CAREFUL', say: 'Careful', pictogram: 'triangle', audio: ['w_careful'], back: ['v_careful'], meaning: 'CAREFUL – Slow down and pay attention.', okLine: 's229_ok_careful', matchAudio: 'w_careful', matchCard: 'v_careful' },
  { id: 'fire', screenId: '2.2.5', word: 'FIRE', say: 'Fire', pictogram: 'flame', audio: ['w_fire'], back: ['v_fire'], meaning: 'FIRE – Leave safely using a safe exit.', okLine: 's229_ok_fire', matchAudio: 'w_fire', matchCard: 'v_fire' },
  { id: 'help', screenId: '2.2.6', word: 'HELP', say: 'Help', pictogram: 'hand', audio: ['w_help'], back: ['v_help'], meaning: 'HELP – Someone needs assistance.', okLine: 's229_ok_help', matchAudio: 'w_help', matchCard: 'v_help' },
  { id: 'mind', screenId: '2.2.7', word: 'MIND', say: 'Mind', pictogram: 'step', audio: ['w_mindstep', 'w_mindhead'], back: ['v_mind_step', 'v_mind_head'], meaning: 'MIND – Pay attention to something that could hurt you.', okLine: 's229_ok_mind', matchAudio: 'w_mindhead', matchCard: 'v_mind_head' }
];

// Three urgency clues saved to My Notes (2.4.8).
export const CLUES = [
  { id: 'tone', title: 'Tone', icon: 'wave', pic: 'clue_tone', detail: 'A loud or sharp voice', example: 'clue_tone', exampleText: '“Stop!”' },
  { id: 'repetition', title: 'Repetition', icon: 'repeat', pic: 'clue_repeat', detail: 'Words said again', example: 'clue_repeat', exampleText: '“Stop! Stop!”' },
  { id: 'strong', title: 'Strong words', icon: 'now', pic: 'clue_now', detail: 'Strong words such as ‘Stop’ or ‘Now’', example: 'clue_strong', exampleText: '“Now!”' }
];

// Fixed, ordered urgency response levels (never shuffled).
export const URGENCY_LEVELS = [
  { id: 'A', label: 'Carry on carefully.', icon: 'walk', pic: 'lvl_a' },
  { id: 'B', label: 'Slow down or step aside.', icon: 'aside', pic: 'lvl_b' },
  { id: 'C', label: 'Act immediately.', icon: 'act', pic: 'lvl_c' }
];

export const STAGES = [
  { id: '2.1', title: 'Experience and respond', kind: 'Experience', minutes: '7 min', icon: 'box', blurb: 'Carry the supplies to your desk. Something happens at the corridor corner.' },
  { id: '2.2', title: 'Warning Word Game', kind: 'Learn', minutes: '8 min', icon: 'cards', blurb: 'Learn six warning words and what to do when you hear them.' },
  { id: '2.3', title: 'Hear it, act on it', kind: 'Listen', minutes: '14 min', icon: 'ear', blurb: 'Hear warnings in noisy places and choose the right action.' },
  { id: '2.4', title: 'How urgent is it?', kind: 'Judge', minutes: '6 min', icon: 'gauge', blurb: 'Listen to the voice. Decide how quickly you should act.' },
  { id: '2.5', title: 'Give the right warning', kind: 'Speak', minutes: '16 min', icon: 'mic', blurb: 'Use your own voice to keep other people safe.' },
  { id: '2.6', title: 'Why warnings are short', kind: 'Read', minutes: '7 min', icon: 'book', blurb: 'Read about a warning used by sailors and pilots.' }
];

// ---------------------------------------------------------------------------
// The 49 screen records.
// ---------------------------------------------------------------------------
const C = (id, alt, art) => ({ id, alt, art });
const listen = (n, id, title, scene, warn, ambience, level, choices, extra = {}) => ({
  id, stage: '2.3', title, type: 'listen', lo: ['L-P1'], round: n, of: 8,
  instruction: 'Listen. Choose the action.', visual: scene, audio: { warning: warn }, ambience: { id: ambience, level },
  choices, correctId: choices[0].id, feedback: { correct: warn.replace('_warn', '_ok'), incorrect: warn.replace('_warn', '_no') },
  safeAnim: choices[0].art, assets: [scene, ...choices.map(c => c.art), ambience], ...extra
});
const urgency = (id, title, scene, model, correctId, fb, extra = {}) => ({
  id, stage: '2.4', title, type: 'urgency', lo: ['L-P2'], instruction: 'How quickly should you act?', visual: scene,
  audio: { warning: model }, choices: URGENCY_LEVELS, correctId, feedback: { correct: fb, incorrect: fb }, assets: [scene], ...extra
});
const speak = (id, title, lo, scene, instruction, audio, extra = {}) => ({
  id, stage: '2.5', title, type: 'speak', lo, instruction, visual: scene, audio, recorder: { maxSeconds: 20 }, assets: [scene], ...extra
});

const RAW = [
  // ---------------- Stage 2.1 ----------------
  { id: '2.1.1', stage: '2.1', title: 'Continue the story', type: 'story', lo: ['Context'], instruction: 'Take the box to your desk.', visual: 'reception_box', audio: { lines: ['s211_pic'] }, opening: true, script: 'receptionBox', assets: ['bg_reception', 'char_pic', 'prop_supply_box', 'prop_fp_box'] },
  { id: '2.1.2', stage: '2.1', title: 'Experience the warning', type: 'walk', lo: ['L-P1', 'L-T1'], instruction: 'Hold to walk. Release to stop.', visual: 'corridor_corner', audio: { warning: 's212_warn', safe: 's212_safe', nearMiss: 's212_near' }, ambience: { id: 'amb_workplace', level: 0.12 },
    walk: { speed: 1.25, triggerMin: 3, triggerMax: 6, responseWindow: 1.8, hazardDistance: 3.4 }, assets: ['bg_corridor_corner', 'prop_fp_box', 'prop_trolley', 'char_trolley'] },
  { id: '2.1.3', stage: '2.1', title: 'Replay and reflect', type: 'replayRecord', lo: ['L-P1', 'L-T1'], instruction: 'Which word or phrase made you stop?', visual: 'corridor_top', audio: { intro: 's213_nar', replay: 's212_warn', models: ['s213_model_a', 's213_model_b'], feedback: 's213_fb' }, recorder: { maxSeconds: 20 },
    accept: ['Stop', 'Watch out', 'I heard the word ‘Stop’.', 'The words ‘Watch out’ made me stop.'], assets: ['bg_corridor_top'] },
  { id: '2.1.4', stage: '2.1', title: 'Reply to the colleague', type: 'speak', lo: ['Module 1 courtesy recall'], instruction: 'Reply to your colleague.', visual: 'corridor_colleague', audio: { pre: [{ line: 's214_col', actor: 'colleague' }], intro: 's214_nar', model: 's214_model' }, recorder: { maxSeconds: 15 }, script: 'colleagueReply',
    accept: ['Yes, I am fine. Thank you.', 'I am all right, thank you.', 'Yes, I am okay. Thank you for asking.', 'Do not worry. I am fine.', 'I am fine. Thank you for checking.'], assets: ['bg_corridor_side', 'char_trolley', 'prop_trolley'] },
  { id: '2.1.5', stage: '2.1', title: 'Transition to warning words', type: 'story', lo: ['L-T1'], instruction: 'Warning words.', visual: 'desk_arrive', audio: { lines: ['s215_nar'] }, script: 'deskArrive', assets: ['bg_desk', 'prop_supply_box', 'char_narrator'] },

  // ---------------- Stage 2.2 ----------------
  { id: '2.2.1', stage: '2.2', title: 'Learn the words', type: 'vocabHub', lo: ['V-P1', 'L-P1'], instruction: 'Tap a card to learn its meaning.', visual: 'desk_muted', audio: { intro: 's221_nar' }, cards: WORDS.map(w => w.screenId), assets: ['bg_desk'] },
  ...WORDS.map(w => ({ id: w.screenId, stage: '2.2', title: w.word, type: 'vocabCard', lo: ['V-P1'], instruction: 'Listen. Then read the meaning.', visual: w.back[0], wordId: w.id, audio: { model: w.audio }, hub: '2.2.1', assets: [`picto_${w.pictogram}`, ...w.back] })),
  { id: '2.2.8', stage: '2.2', title: 'Say the warning words', type: 'vocabSay', lo: ['V-P1'], instruction: 'Listen and say.', visual: 'desk_muted', audio: { intro: 's228_nar', feedback: 's228_fb' }, recorder: { maxSeconds: 15 }, subrounds: WORDS.map(w => ({ id: `say_${w.id}`, wordId: w.id })), assets: ['bg_desk'] },
  { id: '2.2.9', stage: '2.2', title: 'Match the warning with the action', type: 'vocabMatch', lo: ['V-P1', 'L-P1'], instruction: 'Listen and choose the action.', visual: 'desk_muted', audio: { intro: 's229_nar' },
    choices: WORDS.map(w => C(w.id, '', w.matchCard)), feedback: { incorrect: 's229_no' },
    subrounds: WORDS.map(w => ({ id: `match_${w.id}`, wordId: w.id, audio: w.matchAudio, correctId: w.id, feedback: w.okLine })), assets: WORDS.map(w => w.matchCard) },
  { id: '2.2.10', stage: '2.2', title: 'Game completion', type: 'summary', lo: ['V-P1'], instruction: 'Six warning words learned.', visual: 'words_done', audio: { lines: ['s2210_nar'] }, summary: 'words', chime: true, assets: [] },

  // ---------------- Stage 2.3 ----------------
  { id: '2.3.1', stage: '2.3', title: 'Game instruction', type: 'listenIntro', lo: ['L-P1'], instruction: 'Listen. Choose the action.', visual: 'listen_intro', audio: { intro: 's231_nar' }, assets: [] },
  listen(1, '2.3.2', 'Road', 'sit_road', 's232_warn', 'amb_traffic', 0.16, [C('stand_still', 'A person stands at the edge of the road.', 'a_road_stand'), C('keep_crossing', 'A person walks across the road.', 'a_road_cross'), C('run_forward', 'A person runs onto the road.', 'a_road_run'), C('look_phone', 'A person steps forward looking at a phone.', 'a_road_phone')], { keywords: ['Stop'] }),
  listen(2, '2.3.3', 'Market lane', 'sit_market', 's233_warn', 'amb_market', 0.2, [C('step_aside', 'A person stands to the side of the lane.', 'a_market_aside'), C('keep_forward', 'A person walks along the lane.', 'a_market_forward'), C('towards_cart', 'A person walks up to the cart.', 'a_market_towards'), C('stand_path', 'A person stands in the middle of the lane.', 'a_market_path')], { keywords: ['Watch out'] }),
  listen(3, '2.3.4', 'Kitchen', 'sit_kitchen', 's234_warn', 'amb_kitchen', 0.24, [C('hand_away', 'A person holds their hand away from the pan.', 'a_kitchen_away'), C('touch_pan', 'A person puts a hand on the pan.', 'a_kitchen_touch'), C('pick_up', 'A person lifts the pan with bare hands.', 'a_kitchen_lift'), C('lean_over', 'A person leans over the pan.', 'a_kitchen_lean')], { keywords: ['Careful'] }),
  listen(4, '2.3.5', 'Workplace', 'sit_work', 's235_warn', 'amb_workplace', 0.28, [C('leave_exit', 'A person walks to the exit door.', 'a_fire_exit'), C('keep_working', 'A person sits working at a desk.', 'a_fire_work'), C('collect_bag', 'A person bends to pick up a bag.', 'a_fire_bag'), C('towards_fire', 'A person walks towards a smoky doorway.', 'a_fire_towards')], { keywords: ['Fire'] }),
  listen(5, '2.3.6', 'Home passage', 'sit_home', 's236_warn', 'amb_household', 0.3, [C('bend_under', 'A person bends low while walking.', 'a_home_bend'), C('walk_upright', 'A person walks upright.', 'a_home_upright'), C('jump', 'A person jumps.', 'a_home_jump'), C('look_phone', 'A person walks looking at a phone.', 'a_home_phone')], { keywords: ['Mind your head'] }),
  listen(6, '2.3.7', 'Street', 'sit_street', 's237_warn', 'amb_street', 0.34, [C('offer_help', 'A person kneels beside someone and signals to another person.', 'a_help_offer'), C('walk_away', 'A person walks away.', 'a_help_away'), C('take_photo', 'A person holds up a phone camera.', 'a_help_photo'), C('look_phone', 'A person stands looking at a phone.', 'a_help_phone')], { keywords: ['Help'] }),
  listen(7, '2.3.8', 'Stairs', 'sit_stairs', 's238_warn', 'amb_footsteps', 0.38, [C('look_step', 'A person looks down and steps slowly.', 'a_stairs_look'), C('run_down', 'A person runs down the stairs.', 'a_stairs_run'), C('look_phone', 'A person walks down looking at a phone.', 'a_stairs_phone'), C('step_blind', 'A person steps down while looking away.', 'a_stairs_blind')], { keywords: ['Mind the step'] }),
  listen(8, '2.3.9', 'Storage area', 'sit_storage', 's239_warn', 'amb_busy_workplace', 0.42, [C('move_away', 'A person moves away from the shelf.', 'a_store_away'), C('stand_below', 'A person stands below the shelf.', 'a_store_below'), C('catch_boxes', 'A person reaches up towards the boxes.', 'a_store_catch'), C('towards_shelf', 'A person walks towards the shelf.', 'a_store_towards')], { keywords: ['Look out'] }),
  { id: '2.3.10', stage: '2.3', title: 'Game completion', type: 'summary', lo: ['L-P1'], instruction: 'Listen for the important word.', visual: 'listen_done', audio: { lines: ['s2310_nar'] }, summary: 'listening', assets: [] },

  // ---------------- Stage 2.4 ----------------
  { id: '2.4.1', stage: '2.4', title: 'Activity introduction', type: 'urgencyIntro', lo: ['L-P2'], instruction: 'How quickly should you act?', visual: 'urgency_intro', audio: { intro: 's241_nar' }, choices: URGENCY_LEVELS, assets: ['char_narrator'] },
  urgency('2.4.2', 'Pantry 1', 'u_pantry', 's242_careful_calm', 'A', 's242_fb', { pair: 'pantry', authorTone: 'calm', script: 'pantryCalm' }),
  urgency('2.4.3', 'Pantry 2', 'u_pantry', 's243_careful_urgent', 'C', 's243_fb', { pair: 'pantry', authorTone: 'urgent', script: 'pantryUrgent' }),
  urgency('2.4.4', 'Doorway 1', 'u_doorway', 's244_mindstep_calm', 'A', 's244_fb', { pair: 'doorway', authorTone: 'calm', script: 'doorCalm' }),
  urgency('2.4.5', 'Doorway 2', 'u_doorway', 's245_mindhead_urgent', 'C', 's245_fb', { pair: 'doorway', authorTone: 'urgent', script: 'doorUrgent' }),
  urgency('2.4.6', 'Corridor 1', 'u_corridor', 's246_firedrill_calm', 'A', 's246_fb', { pair: 'corridor', authorTone: 'calm', script: 'drillCalm' }),
  urgency('2.4.7', 'Corridor 2', 'u_corridor', 's247_fire_urgent', 'C', 's247_fb', { pair: 'corridor', authorTone: 'urgent', script: 'fireUrgent' }),
  { id: '2.4.8', stage: '2.4', title: 'Learn the three clues', type: 'clues', lo: ['L-T1', 'L-P2'], instruction: 'Tone. Repetition. Strong words.', visual: 'clues', audio: { intro: 's248_nar' }, clues: CLUES.map(c => c.id), assets: [] },
  urgency('2.4.9', 'Independent practice 1', 'u_cable', 's249_cable_calm', 'B', 's249_fb', { authorTone: 'calm', script: 'cableCalm', ambience: { id: 'amb_workplace', level: 0.2 } }),
  urgency('2.4.10', 'Independent practice 2', 'u_shelf', 's2410_shelf_urgent', 'C', 's2410_fb', { authorTone: 'urgent', script: 'shelfUrgent', ambience: { id: 'amb_busy_workplace', level: 0.2 } }),

  // ---------------- Stage 2.5 ----------------
  { id: '2.5.1', stage: '2.5', title: 'Round 1: Guided example', type: 'example', lo: ['V-P1'], instruction: 'Example: Careful! Glass!', visual: 'sp_shop', audio: { intro: 's251_nar', model: 's251_model' }, bubble: 'Careful! Glass!', script: 'shopGlass', assets: ['bg_shop', 'prop_glass', 'char_shopper'] },
  speak('2.5.2', 'Round 1: Give a warning', ['V-P1'], 'sp_kitchen', 'Give a short warning.', { intro: 's252_nar', model: 's252_model' }, { script: 'hotPan' }),
  speak('2.5.3', 'Round 1: Independent practice', ['V-P1'], 'sp_drain', 'What would you say?', { intro: 's253_nar', model: 's253_model' }, { script: 'openDrain' }),
  speak('2.5.4', 'Round 2: Choose the right tone', ['V-P1', 'L-P2'], 'sp_pantry', 'Choose your tone.', { intro: 's254_nar', model: 's254_model_calm' }, { script: 'wetFloor', instructionAfterTone: 'Record your warning.', tone: { correctId: 'calm', feedback: { calm: { line: 's254_calm_fb', actor: 'colleague' }, urgent: { line: 's254_urgent_fb' } } } }),
  speak('2.5.5', 'Round 2: Urgent warning', ['V-P1', 'L-P2'], 'sp_shelf', 'Choose your tone.', { intro: 's255_nar', model: 's255_model_urgent' }, { script: 'fallingBox', instructionAfterTone: 'Record your warning.', tone: { correctId: 'urgent', feedback: { calm: { line: 's255_fb' }, urgent: { line: 's255_fb' } } } }),
  speak('2.5.6', 'Round 3: Pass the warning on', ['V-P1', 'S-P4 (optional prep)'], 'sp_relay', 'Tell them what the danger is and where it is.', { pre: [{ line: 's256_col', actor: 'colleague' }], intro: 's256_nar', model: 's256_model' }, { script: 'relay', relay: { danger: ['wet', 'slippery', 'water'], location: ['store room', 'storeroom', 'store'] } }),
  speak('2.5.7', 'Round 4: Apply in a new place', ['V-P1', 'L-P2'], 'sp_scooter', 'Warn your friend.', { intro: 's257_nar', model: 's257_model' }, { script: 'scooter' }),
  speak('2.5.8', 'Explain after the warning', ['Module 1 courtesy recall'], 'sp_after', 'Explain why you shouted.', { pre: [{ line: 's258_friend', actor: 'friend' }], intro: 's258_nar', model: 's258_model' }, { script: 'explain' }),
  { id: '2.5.9', stage: '2.5', title: 'Activity completion', type: 'summary', lo: ['V-P1', 'L-T1'], instruction: 'Small risk – Calm warning. Immediate danger – Urgent warning.', visual: 'tone_done', audio: { lines: ['s259_nar'] }, summary: 'tones', assets: [] },

  // ---------------- Stage 2.6 ----------------
  { id: '2.6.1', stage: '2.6', title: 'Predict and read', type: 'reading', lo: ['L-T1'], instruction: 'Why One Word Can Save a Ship.', visual: 'art_ship_radio', audio: { intro: 's261_nar', readAloud: 's261_passage' }, reading: 'R-A3', assets: ['bg_desk', 'art_ship_radio'] },
  { id: '2.6.2', stage: '2.6', title: 'Understand the main reason', type: 'mcq', lo: ['L-T1'], instruction: 'Why is a short warning useful when there is danger?', visual: 'art_ship_radio', audio: { intro: 's262_nar' }, reading: 'R-A3',
    choices: [{ id: 'A', label: 'It gives people time to act.' }, { id: 'B', label: 'It makes the message sound friendly.' }, { id: 'C', label: 'It gives more details about the danger.' }], correctId: 'A', feedback: { correct: 's262_ok', incorrect: 's262_no' }, assets: [] },
  { id: '2.6.3', stage: '2.6', title: 'Find the reasons', type: 'reasonSort', lo: ['L-T1'], instruction: 'Choose the three reasons why sailors and pilots use one short warning word.', visual: 'art_ship_radio', audio: { intro: 's263_nar' }, reading: 'R-A3', boxLabel: 'Why one word?',
    choices: [{ id: 'time', label: 'There is little time in danger.', icon: 'clock', pic: 'why_clock' }, { id: 'noise', label: 'It is easy to hear in noise.', icon: 'ear', pic: 'why_ear' }, { id: 'international', label: 'It is recognised internationally.', icon: 'globe', pic: 'why_globe' }, { id: 'nice', label: 'It sounds nice.' }],
    correctIds: ['time', 'noise', 'international'], feedback: { correct: 's263_ok', incorrect: 's263_no' }, assets: [] },
  { id: '2.6.4', stage: '2.6', title: 'Connect the concept with listening', type: 'compare', lo: ['L-T1'], instruction: 'Listen to both warnings. Which one helps you act sooner?', visual: 'cmp_trolley', audio: { intro: 's264_nar', a: 's264_a', b: 's264_b' },
    choices: [{ id: 'A', label: 'A' }, { id: 'B', label: 'B' }], correctId: 'A', highlight: 'stop', feedback: { correct: 's264_fb', incorrect: 's264_fb' }, assets: ['bg_corridor_side', 'prop_trolley'] },
  { id: '2.6.5', stage: '2.6', title: 'Segment wrap and story bridge', type: 'story', lo: ['L-T1', 'L-P1', 'L-P2', 'V-P1'], instruction: 'Listen. Understand. Act.', visual: 'reception_wrap', audio: { lines: ['s265_nar', 's265_pic'] }, script: 'wrap', final: true, assets: ['bg_reception', 'char_pic'] }
];

// Linear order + next pointers. Card detail screens (2.2.2–2.2.7) return to the hub.
export const SCREENS = RAW.map((s, i) => ({ ...s, index: i, next: s.hub ? s.hub : (RAW[i + 1] ? RAW[i + 1].id : null) }));
SCREENS.find(s => s.id === '2.2.1').next = '2.2.8';
SCREENS.find(s => s.id === '2.6.5').next = null;
export const SCREEN_BY_ID = Object.fromEntries(SCREENS.map(s => [s.id, s]));
export const screensOfStage = stageId => SCREENS.filter(s => s.stage === stageId);

// ---------------------------------------------------------------------------
// The narrator panel (bottom dock). It shows what the narrator says, line by line, and lets the learner step
// back and forward through it, hear a line again, or hide the panel. The pattern is the narrator of Module 1 /
// Segment 1: an opening (welcome, goals, scene), a task line on every screen, feedback, then a link to what is next.
// The words are this segment's own: every line the narrator speaks is in LINES above.
// ---------------------------------------------------------------------------
export const NARRATION = {
  name: 'Narrator',
  // 2.1.1 only: welcome, the goals (shown as a list while they are read), then the scene. New lines (see LINES).
  opening: { hi: 'n_open_hi', listTitle: 'In this segment, you will learn to:', goals: ['n_open_g1', 'n_open_g2', 'n_open_g3', 'n_open_g4'], scene: 'n_open_story' },
  // Screens on which the script gives the narrator no line. The panel shows a reminder in text only (no voice):
  // words taken unchanged from the line or instruction named in `from`, which the learner has already met.
  remind: {
    walk: { text: 'Take the box to your desk.', from: { screen: '2.1.1' } },
    vocabCard: { text: 'Listen to the warning and find out what it means.', from: { line: 's221_nar' } },
    listen: { text: 'Listen for the important word. Choose the picture that shows what to do.', from: { line: 's231_nar' } },
    urgency: { text: 'Listen carefully and decide how quickly you should act.', from: { line: 's241_nar' } }
  },
  // Last screen of a stage: the feedback sheet names the stage that comes next (interface microcopy).
  stageKicker: (n, total) => `Stage ${n} of ${total}`, stageDone: 'Stage complete', nextStage: 'Next:'
};
// What the narrator panel shows when a screen opens: the screen's own narrator line if it has one
// (it is spoken by the screen as before), otherwise the text-only reminder for that kind of screen.
export function narratorSeed(screen) {
  if (screen.opening) return { line: NARRATION.opening.hi };
  const a = screen.audio || {};
  if (typeof a.intro === 'string') return { line: a.intro };
  const first = (a.lines || []).find(id => LINES[id] && LINES[id].speaker === 'narrator');
  if (first) return { line: first };
  const r = NARRATION.remind[screen.type];
  return r ? { text: r.text } : null;
}

// Learner-facing interface microcopy that is not part of the supplied curriculum
// script (flagged in README for editorial review).
export const UI = {
  notQuite: 'Not quite',
  wellDone: 'Well done',
  urgencyCoach: 'Listen again. How quickly should you act?',
  toneCalmFirst: 'Choose Calm or Urgent first.',
  practiseAloud: 'Practise aloud without recording',
  saidIt: 'I have said it aloud',
  compare: 'Compare your answer with the example.',
  supportedNote: 'Transcript support is on. This round is saved as supported practice.',
  draftNotice: 'Draft reading text – awaiting editorial approval.',
  endState: 'You have completed Segment 2: Watch Out!',
  segment3Missing: 'Segment 3 is not part of this package yet.'
};
