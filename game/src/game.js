// WORDLINK game rules — state, the chain twist, validation and scoring.
// Pure logic: no DOM here, so the same rules drive the live game and the
// deterministic screenshot states.

import { WORD_SET } from "./words.js";
import { findTilesForWord, makeBoard } from "./board.js";

export const START_TIME = 90;
export const TIME_BONUS = 4;
export const MAX_TIME = 99;
export const MIN_WORD = 3;

// Scrabble-flavoured letter values: everyday letters 1, rare letters pay more.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

export function letterValue(letter) {
  return LETTER_VALUES[letter.toUpperCase()] ?? 1;
}

// Score for one accepted word. Chain length counts the words already accepted
// in a row (0 for the first word): each link adds +25% to the word's points.
export function scoreWord(word, chainLength) {
  const letters = word.toUpperCase();
  let base = 0;
  for (const ch of letters) base += letterValue(ch);
  const lengthBonus = letters.length >= 5 ? (letters.length - 4) * 3 : 0;
  const multiplier = 1 + 0.25 * chainLength;
  return Math.round((base + lengthBonus) * multiplier);
}

export function createGame(seed) {
  return {
    seed,
    board: makeBoard(seed),
    screen: "start", // "start" | "play" | "end"
    timeLeft: START_TIME,
    score: 0,
    chain: 0, // accepted words in a row (the chain length)
    longestChain: 0,
    words: [], // { word, points, tiles }
    longestWord: "",
    current: [], // tile indices of the word being typed
    lastLetter: null, // required first letter of the next word (null = any)
    message: null, // { kind: "ok" | "error", text }
    over: false,
  };
}

// The word the player is currently typing, as a string.
export function currentWord(game) {
  return game.current.map((t) => game.board[t]).join("");
}

// Try to add one typed/clicked letter to the current word. Returns true when
// the letter landed on a free tile, false when the board has no free tile
// with that letter (the caller shows "Letter not on the board").
export function addLetter(game, letter) {
  const upper = letter.toUpperCase();
  const used = new Set(game.current);
  for (let t = 0; t < game.board.length; t++) {
    if (!used.has(t) && game.board[t] === upper) {
      game.current.push(t);
      return true;
    }
  }
  return false;
}

// Add one specific tile (mouse/touch click). Returns false when the tile is
// already part of the word being typed.
export function addTile(game, index) {
  if (game.current.includes(index)) return false;
  game.current.push(index);
  return true;
}

export function removeLastLetter(game) {
  game.current.pop();
}

export function clearCurrent(game) {
  game.current = [];
}

// Validate the current word against every rule, in the order the player
// should hear about them. Returns { ok: true } or { ok: false, reason }.
export function validateWord(game) {
  const word = currentWord(game).toLowerCase();
  if (word.length < MIN_WORD) return { ok: false, reason: "Too short — need at least 3 letters" };
  if (game.lastLetter && word[0] !== game.lastLetter.toLowerCase()) {
    return { ok: false, reason: `Must start with ${game.lastLetter}` };
  }
  if (!WORD_SET.has(word)) return { ok: false, reason: "Not in the word list" };
  if (findTilesForWord(game.board, word) === null) {
    return { ok: false, reason: "Letter not on the board" };
  }
  return { ok: true, word };
}

// Submit the current word. On success the word is banked, the chain grows,
// time is topped up and points are awarded. Returns the outcome for the UI.
export function submitWord(game) {
  const check = validateWord(game);
  if (!check.ok) {
    game.message = { kind: "error", text: check.reason };
    return { ok: false, reason: check.reason };
  }
  const word = check.word;
  const points = scoreWord(word, game.chain);
  const tiles = findTilesForWord(game.board, word) ?? [...game.current];
  game.words.push({ word, points, tiles });
  game.score += points;
  game.chain += 1;
  game.longestChain = Math.max(game.longestChain, game.chain);
  if (word.length > game.longestWord.length) game.longestWord = word;
  game.lastLetter = word[word.length - 1].toUpperCase();
  game.timeLeft = Math.min(MAX_TIME, game.timeLeft + TIME_BONUS);
  game.message = { kind: "ok", text: `+${points} — ${word.toUpperCase()}` };
  game.current = [];
  return { ok: true, word, points, tiles };
}

export function tick(game, seconds = 1) {
  if (game.screen !== "play" || game.over) return;
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
  if (game.timeLeft <= 0) {
    game.over = true;
    game.screen = "end";
  }
}

export function startGame(game) {
  game.screen = "play";
  game.over = false;
}

export function restartGame(game, seed) {
  const fresh = createGame(seed);
  fresh.screen = "play";
  return fresh;
}
