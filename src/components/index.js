// Screen-type → component registry.
import { story } from './story.js';
import { walk } from './walk.js';
import { replayRecord } from './replay.js';
import { speak, example } from './speak.js';
import { vocabHub, vocabCard, vocabSay, vocabMatch } from './vocab.js';
import { summary } from './summary.js';
import { listenIntro, listen } from './listen.js';
import { urgencyIntro, urgency, clues } from './urgency.js';
import { reading, mcq, reasonSort, compare } from './reading.js';

export const COMPONENTS = { story, walk, replayRecord, speak, example, vocabHub, vocabCard, vocabSay, vocabMatch, summary, listenIntro, listen, urgencyIntro, urgency, clues, reading, mcq, reasonSort, compare };
