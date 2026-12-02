// WORDTAIL's front door: read ?seed= and ?shot=, wire the buttons and the
// keyboard, and run the 20-second clock. With no ?shot= it is the game a
// person plays; with one it is a frozen frame of that same game.
import { HINT_COST, mulberry32 } from './rules.js';
import { createRun, saveBest, startRun, submitWord, timeOut, useHint } from './state.js';
import { focusInput, renderBest, renderEnd, renderPlay, showFeedback, showHint, showScreen } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 2147483647);
const random = mulberry32(seed);
const shot = params.get('shot');

const input = document.getElementById('word-input');
const form = document.getElementById('word-form');
const hintButton = document.getElementById('btn-hint');

let run;
let timer = null;

/** One clock tick: a second passes, the bar shrinks, and at zero a life goes. */
function tick() {
  run.timeLeft -= 1;
  if (run.timeLeft <= 0) {
    const result = timeOut(run);
    if (run.screen === 'end') {
      stopClock();
      finishRun();
      return;
    }
    showFeedback(result.reason, false);
  }
  renderPlay(run);
}

function startClock() {
  stopClock();
  timer = setInterval(tick, 1000);
}

function stopClock() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

/** The run is over: save the best, show the end screen. */
function finishRun() {
  const best = saveBest(run);
  renderEnd(run, best);
  showScreen('end');
}

/** Play the word in the box, then say what happened. */
function playWord() {
  const text = input.value;
  if (text.trim() === '') return;
  const result = submitWord(run, text);
  input.value = '';
  if (result.type === 'linked') {
    const kind = result.kind === 'short' ? 'SHORT LINK' : 'FULL LINK';
    const doubled = result.longLink ? ' — LONG LINK ×2!' : '';
    showFeedback(`+${result.points} ${kind}! ${result.word.toUpperCase()} keeps the chain alive.${doubled}`, true);
  } else {
    showFeedback(result.reason, false);
  }
  if (run.screen === 'end') {
    stopClock();
    finishRun();
    return;
  }
  renderPlay(run);
  focusInput();
}

/** A hint: a word that fits, for 20 points, shown under the box. */
function takeHint() {
  if (run.screen !== 'play') return;
  const suggestion = useHint(run);
  if (suggestion === null) {
    showFeedback('No word in the book can follow this tail — the chain ends here.', false);
    return;
  }
  showHint(suggestion, HINT_COST);
  showFeedback(`Hint taken (−${HINT_COST}). The chain goes on.`, true);
  renderPlay(run);
  focusInput();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  playWord();
});
hintButton.addEventListener('click', takeHint);
document.getElementById('btn-start').addEventListener('click', () => {
  startRun(run);
  renderPlay(run);
  showScreen('play');
  showFeedback(`Your start word is ${run.startWord.toUpperCase()} — link on ${run.startWord.slice(-2).toUpperCase()}.`, true);
  focusInput();
  startClock();
});
document.getElementById('btn-again').addEventListener('click', () => {
  run = createRun(random);
  renderBest();
  showScreen('howto');
  showFeedback('', true);
});
document.addEventListener('keydown', (event) => {
  if ((event.key === 'h' || event.key === 'H') && run.screen === 'play' && document.activeElement !== input) {
    takeHint();
  }
});

if (shot !== null) {
  // A staged frame: the same game, played forward by its own rules, clock frozen.
  const staged = stageShot(shot, random);
  run = staged.run;
} else {
  run = createRun(random);
  renderBest();
  showScreen('howto');
}
