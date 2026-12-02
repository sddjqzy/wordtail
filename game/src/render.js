// The page: three screens (how to play, play, end of run) and the live
// read-outs — score, links, lives, clock, tail and the chain itself.
import { WORD_SECONDS } from './rules.js';
import { currentTail, currentWord, loadBest, tailIsDead } from './state.js';

const $ = (id) => document.getElementById(id);

const screens = {
  howto: $('screen-howto'),
  play: $('screen-play'),
  end: $('screen-end'),
};

/** Show one screen and hide the others. */
export function showScreen(name) {
  for (const [key, element] of Object.entries(screens)) {
    element.hidden = key !== name;
  }
}

/** The best score line on the how-to screen. */
export function renderBest() {
  const best = loadBest();
  $('best-howto').textContent = String(best.score);
  $('best-chain-howto').textContent = String(best.chain);
}

/** Everything a player watches while playing: HUD, tail, chain, clock. */
export function renderPlay(run) {
  $('hud-score').textContent = String(run.score);
  $('hud-links').textContent = String(run.chain.length);
  $('hud-lives').textContent = '●'.repeat(run.lives) + '○'.repeat(3 - run.lives);
  $('hud-time').textContent = String(run.timeLeft);
  const timerBox = document.querySelector('.timer-box');
  const timerBar = $('timer-bar');
  const low = run.timeLeft <= 5;
  timerBox.classList.toggle('low', low);
  timerBar.classList.toggle('low', low);
  $('timer-fill').style.width = `${(run.timeLeft / WORD_SECONDS) * 100}%`;

  const tail = currentTail(run);
  $('tail-letters').textContent = tail.toUpperCase();
  const dead = tailIsDead(run);
  $('tail-note').textContent = dead
    ? `No word starts with ${tail.toUpperCase()} — link on the last letter, ${currentWord(run).slice(-1).toUpperCase()}, for half points.`
    : 'Your word must start with these two letters.';

  const chain = $('chain');
  chain.innerHTML = '';
  const startItem = document.createElement('li');
  startItem.textContent = run.startWord.toUpperCase();
  if (run.chain.length === 0) startItem.classList.add('latest');
  chain.append(startItem);
  for (const entry of run.chain) {
    const item = document.createElement('li');
    const head = document.createElement('span');
    head.textContent = entry.word.slice(0, 2).toUpperCase();
    head.className = 'link-tail';
    const rest = document.createElement('span');
    rest.textContent = entry.word.slice(2).toUpperCase();
    const points = document.createElement('span');
    points.className = 'points';
    points.textContent = ` +${entry.points}${entry.longLink ? ' ×2' : ''}`;
    item.append(head, rest, points);
    if (entry === run.chain[run.chain.length - 1]) item.classList.add('latest');
    if (entry.kind === 'short') item.classList.add('short-link');
    chain.append(item);
  }
}

/** One line of feedback under the word box: green for a link, red for a miss. */
export function showFeedback(message, good) {
  const element = $('feedback');
  element.textContent = message;
  element.className = `feedback ${good ? 'good' : 'bad'}`;
}

/** The hint line: the suggested word and what it cost. */
export function showHint(suggestion, cost) {
  const element = $('hint-line');
  if (suggestion === null) {
    element.hidden = true;
    return;
  }
  element.hidden = false;
  const kind = suggestion.kind === 'full' ? 'a full link' : 'a short link';
  element.innerHTML = '';
  const text = document.createTextNode(`Hint (${kind}, −${cost}): try `);
  const word = document.createElement('b');
  word.textContent = suggestion.word.toUpperCase();
  element.append(text, word);
}

/** The end of a run: final score, stats and the whole chain to look back on. */
export function renderEnd(run, best) {
  $('end-title').textContent = run.chain.length >= 10 ? 'A fine tail!' : "The tail ran out";
  $('end-reason').textContent = run.overReason;
  $('end-score').textContent = String(run.score);
  $('end-links').textContent = String(run.chain.length);
  $('end-longest').textContent = run.longestWord ? run.longestWord.toUpperCase() : '—';
  $('end-long').textContent = String(run.longLinks);
  $('end-best').textContent = String(best.score);
  const words = [run.startWord, ...run.chain.map((entry) => entry.word)];
  $('end-chain').textContent = words.map((word) => word.toUpperCase()).join(' → ');
}

/** Focus the word box so the keyboard is ready the moment play starts. */
export function focusInput() {
  $('word-input').focus();
}
