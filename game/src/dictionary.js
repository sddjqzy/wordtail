// The word book, indexed for play: membership, words by their first two
// letters (the full link) and words by their first letter (the short link).
import { WORDS } from './words.js';

export const WORD_COUNT = WORDS.length;

const WORD_SET = new Set(WORDS);

/** First two letters -> the words that start with them, in book order. */
const BY_TWO = new Map();
/** First letter -> the words that start with it, in book order. */
const BY_ONE = new Map();
for (const word of WORDS) {
  const two = word.slice(0, 2);
  if (!BY_TWO.has(two)) BY_TWO.set(two, []);
  BY_TWO.get(two).push(word);
  const one = word[0];
  if (!BY_ONE.has(one)) BY_ONE.set(one, []);
  BY_ONE.get(one).push(word);
}

/** True when the word is in the book. */
export function isWord(word) {
  return WORD_SET.has(word);
}

/** The words that start with these two letters (a full link). */
export function wordsStartingWith(two) {
  return BY_TWO.get(two) ?? [];
}

/** The words that start with this one letter (a short link). */
export function wordsStartingWithLetter(letter) {
  return BY_ONE.get(letter) ?? [];
}

/** True when at least one book word starts with these two letters. */
export function hasFullLink(two) {
  return BY_TWO.has(two);
}

/** Pick one item from a list with the game's seeded random source. */
export function pickWith(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** A random starting word for a fresh run. */
export function randomStartWord(random) {
  return pickWith(random, WORDS);
}

/**
 * A word the player could legally play next from `previous`: a full link when
 * one exists, otherwise a short link on the last letter alone. Skips words
 * already in the chain. Returns null only when no legal word exists at all.
 */
export function suggestNext(previous, used, random) {
  const tail = previous.slice(-2);
  const full = wordsStartingWith(tail).filter((word) => !used.has(word));
  if (full.length > 0) return { word: pickWith(random, full), kind: 'full' };
  const short = wordsStartingWithLetter(previous.slice(-1)).filter((word) => !used.has(word));
  if (short.length > 0) return { word: pickWith(random, short), kind: 'short' };
  return null;
}
