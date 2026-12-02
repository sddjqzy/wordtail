// The run itself: one chain of words, a score, three lives and a clock.
// Pure state and rules — it knows nothing about the page, so the screenshot
// stager can drive it exactly like a player does.
import { hasFullLink, isWord, randomStartWord, suggestNext, wordsStartingWith } from './dictionary.js';
import { HINT_COST, MAX_LIVES, WORD_SECONDS, pointsFor, tailOf } from './rules.js';

export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** A fresh run: one random starting word, an empty chain, full lives. */
export function createRun(random) {
  return {
    screen: SCREEN_HOWTO,
    random,
    startWord: randomStartWord(random),
    chain: [],
    score: 0,
    lives: MAX_LIVES,
    mistakes: 0,
    timeLeft: WORD_SECONDS,
    longLinks: 0,
    longestWord: '',
    hint: null,
    overReason: '',
  };
}

/** The word the chain is hanging from: the last played word, or the start word. */
export function currentWord(run) {
  return run.chain.length === 0 ? run.startWord : run.chain[run.chain.length - 1].word;
}

/** The two letters the next word must start with. */
export function currentTail(run) {
  return tailOf(currentWord(run));
}

/** True when the tail is dead: no book word starts with it, so a short link is open. */
export function tailIsDead(run) {
  return !hasFullLink(currentTail(run));
}

/** Begin play from the how-to screen. */
export function startRun(run) {
  run.screen = SCREEN_PLAY;
  run.timeLeft = WORD_SECONDS;
}

/**
 * Judge one typed word. Returns what happened: a linked word with its points,
 * or a mistake with the reason. A linked word resets the clock; a mistake
 * costs a life and may end the run.
 */
export function submitWord(run, raw) {
  const word = raw.trim().toLowerCase();
  const previous = currentWord(run);
  const tail = tailOf(previous);
  const fail = (reason) => {
    run.mistakes += 1;
    run.lives -= 1;
    run.hint = null;
    run.timeLeft = WORD_SECONDS;
    if (run.lives <= 0) {
      run.screen = SCREEN_END;
      run.overReason = `Three strikes. The last miss: ${reason.toLowerCase()}.`;
    }
    return { type: 'mistake', reason };
  };
  if (word.length < 3) return fail('Too short — words are 3 to 9 letters');
  if (!isWord(word)) return fail(`"${word.toUpperCase()}" is not in the word book`);
  if (run.chain.some((entry) => entry.word === word) || word === run.startWord) {
    return fail(`"${word.toUpperCase()}" is already in the chain`);
  }
  const full = word.startsWith(tail);
  const short = !full && word[0] === previous.slice(-1) && tailIsDead(run);
  if (!full && !short) {
    if (tailIsDead(run)) {
      return fail(`That word must start with ${previous.slice(-1).toUpperCase()} — only a short link is open`);
    }
    return fail(fullLinkExistsMessage(tail));
  }
  const kind = full ? 'full' : 'short';
  const linkNumber = run.chain.length + 1;
  const { points, longLink } = pointsFor(word, linkNumber, kind);
  run.chain.push({ word, kind, points, longLink });
  run.score += points;
  if (longLink) run.longLinks += 1;
  if (word.length > run.longestWord.length) run.longestWord = word;
  run.timeLeft = WORD_SECONDS;
  run.hint = null;
  return { type: 'linked', word, kind, points, longLink, linkNumber };
}

function fullLinkExistsMessage(tail) {
  return `That word must start with ${tail.toUpperCase()} — a full link exists`;
}

/** The clock ran out on this word: a mistake, same as a bad word. */
export function timeOut(run) {
  if (run.screen !== SCREEN_PLAY) return { type: 'idle' };
  const previous = currentWord(run);
  run.mistakes += 1;
  run.lives -= 1;
  run.hint = null;
  run.timeLeft = WORD_SECONDS;
  if (run.lives <= 0) {
    run.screen = SCREEN_END;
    run.overReason = `Time ran out on "${previous.toUpperCase()}" — three strikes, the chain ends.`;
  }
  return { type: 'timeout', reason: 'Time! That word cost a life' };
}

/**
 * Show a word that fits, for 20 points. Returns the suggestion, or null when
 * the chain is truly stuck (no book word can follow at all).
 */
export function useHint(run) {
  const used = new Set(run.chain.map((entry) => entry.word));
  used.add(run.startWord);
  const suggestion = suggestNext(currentWord(run), used, run.random);
  if (suggestion === null) return null;
  run.score = Math.max(0, run.score - HINT_COST);
  run.hint = suggestion;
  return suggestion;
}

/** How many book words could follow this tail — the stager uses it to pick scenes. */
export function fullLinkCount(run) {
  return wordsStartingWith(currentTail(run)).length;
}

/** Best score and best chain, kept in the browser between runs. */
export function loadBest() {
  try {
    const raw = localStorage.getItem('wordtail-best');
    if (!raw) return { score: 0, chain: 0 };
    const parsed = JSON.parse(raw);
    return { score: parsed.score | 0, chain: parsed.chain | 0 };
  } catch {
    return { score: 0, chain: 0 };
  }
}

export function saveBest(run) {
  const best = loadBest();
  const next = {
    score: Math.max(best.score, run.score),
    chain: Math.max(best.chain, run.chain.length),
  };
  try {
    localStorage.setItem('wordtail-best', JSON.stringify(next));
  } catch {
    // Private mode or no storage: the run still counts, it just is not kept.
  }
  return next;
}
