// The screenshot scenes behind ?shot=howto|play|hint|end. Each one plays the
// real rules forward from a fresh run with the seeded random source, so the
// frame is what a short game really looks like — and the same seed always
// gives the same frame. The clock is frozen in a staged scene, so the shot
// never catches the timer mid-tick.
import { suggestNext } from './dictionary.js';
import { HINT_COST } from './rules.js';
import { createRun, currentWord, saveBest, startRun, submitWord, useHint } from './state.js';
import { renderBest, renderEnd, renderPlay, showFeedback, showHint, showScreen } from './render.js';

const PLAY_LINKS = 6;
const HINT_LINKS = 8;
const END_LINKS = 5;
const PLAY_TIME_LEFT = 14;
const HINT_TIME_LEFT = 11;

/** Play `count` legal words forward from the run's start word, by suggestion. */
function autopilot(run, count) {
  let last = null;
  for (let index = 0; index < count; index += 1) {
    const used = new Set(run.chain.map((entry) => entry.word));
    used.add(run.startWord);
    const suggestion = suggestNext(currentWord(run), used, run.random);
    if (suggestion === null) break;
    last = submitWord(run, suggestion.word);
    if (last.type !== 'linked') break;
  }
  return last;
}

function linkLine(result) {
  const kind = result.kind === 'short' ? 'SHORT LINK' : 'FULL LINK';
  const doubled = result.longLink ? ' — LONG LINK ×2!' : '';
  return `+${result.points} ${kind}! ${result.word.toUpperCase()} keeps the chain alive.${doubled}`;
}

/**
 * Set the page to the named scene and return the run and its frozen clock
 * value (null when the scene has no clock). Any other name is the how-to screen.
 */
export function stageShot(name, random) {
  const run = createRun(random);
  if (name === 'play') {
    startRun(run);
    const last = autopilot(run, PLAY_LINKS);
    run.timeLeft = PLAY_TIME_LEFT;
    renderPlay(run);
    showScreen('play');
    if (last !== null) showFeedback(linkLine(last), true);
    return { run, timeLeft: PLAY_TIME_LEFT };
  }
  if (name === 'hint') {
    startRun(run);
    autopilot(run, HINT_LINKS);
    const suggestion = useHint(run);
    run.timeLeft = HINT_TIME_LEFT;
    renderPlay(run);
    showScreen('play');
    showHint(suggestion, HINT_COST);
    showFeedback('Stuck? A hint costs 20 points — and the chain goes on.', true);
    return { run, timeLeft: HINT_TIME_LEFT };
  }
  if (name === 'end') {
    startRun(run);
    autopilot(run, END_LINKS);
    // Three words that are not in the book: three real mistakes, three lives.
    submitWord(run, 'zzzzz');
    submitWord(run, 'qqqqq');
    submitWord(run, 'xxxxx');
    const best = saveBest(run);
    renderEnd(run, best);
    showScreen('end');
    return { run, timeLeft: null };
  }
  renderBest();
  showScreen('howto');
  return { run, timeLeft: null };
}
