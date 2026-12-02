// WORDTAIL's rules, in one place so the how-to screen, the scorer and the
// screenshots all say the same thing.
//
// - FULL LINK: the word starts with the last TWO letters of the previous word.
//   It scores its length in points.
// - LONG LINK: every 10th link, a word of 6 letters or more scores DOUBLE.
// - SHORT LINK: when no book word starts with those two letters, a word
//   starting with the last letter alone scores HALF its length (at least 1).
// - HINT: shows a word that fits, and costs 20 points (the score never goes
//   below zero).
// - CLOCK: 20 seconds a word. A word that is not in the book, does not link,
//   repeats the chain, or arrives too late costs one of 3 lives.
export const WORD_SECONDS = 20;
export const MAX_LIVES = 3;
export const HINT_COST = 20;
export const LONG_LINK_EVERY = 10;
export const LONG_LINK_MIN_LENGTH = 6;

/** Points for a linked word: its length, halved for a short link, doubled for a long link. */
export function pointsFor(word, linkNumber, kind) {
  let points = kind === 'short' ? Math.max(1, Math.floor(word.length / 2)) : word.length;
  const longLink = linkNumber % LONG_LINK_EVERY === 0 && word.length >= LONG_LINK_MIN_LENGTH;
  if (longLink) points *= 2;
  return { points, longLink };
}

/** The last two letters of a word: the tail the next word must match. */
export function tailOf(word) {
  return word.slice(-2);
}

/** A small seeded random source (mulberry32) so a ?seed= run always plays the same. */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
