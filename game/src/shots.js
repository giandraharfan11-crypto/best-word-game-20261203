// WORDLINK screenshot states — deterministic game states for ?shot=.
// The same seed always rebuilds the same board and the same played words,
// so screenshots are reproducible. Nothing here touches the live game.

import { WORDS } from "./words.js";
import { findTilesForWord, makeRng } from "./board.js";
import { createGame, submitWord, addLetter } from "./game.js";

// Deterministic shuffle of the dictionary so the shot chain is stable.
function shuffledWords(seed) {
  const rng = makeRng(seed + 101);
  const list = [...WORDS];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Greedily build a chain of `count` words that are all spellable on the board
// and obey the chain rule (each word starts with the previous word's last letter).
// Tries a few seed offsets so a thin board still yields a full chain.
export function buildChain(board, seed, count) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const pool = shuffledWords(seed + attempt * 977);
    const chain = [];
    const usedWords = new Set();
    let required = null;
    for (const word of pool) {
      if (chain.length >= count) break;
      if (usedWords.has(word)) continue;
      if (required && word[0] !== required) continue;
      if (findTilesForWord(board, word) === null) continue;
      chain.push(word);
      usedWords.add(word);
      required = word[word.length - 1];
    }
    if (chain.length >= count) return chain;
  }
  // Fallback: the longest chain any offset produced.
  let best = [];
  for (let attempt = 0; attempt < 10; attempt++) {
    const pool = shuffledWords(seed + attempt * 977);
    const chain = [];
    const usedWords = new Set();
    let required = null;
    for (const word of pool) {
      if (usedWords.has(word)) continue;
      if (required && word[0] !== required) continue;
      if (findTilesForWord(board, word) === null) continue;
      chain.push(word);
      usedWords.add(word);
      required = word[word.length - 1];
    }
    if (chain.length > best.length) best = chain;
  }
  return best;
}

function acceptChain(game, words) {
  for (const word of words) {
    game.current = [];
    for (const ch of word) addLetter(game, ch);
    const result = submitWord(game);
    if (!result.ok) break;
  }
  game.current = [];
  game.message = null;
}

export function shotState(shot, seed) {
  const game = createGame(seed);
  if (shot === "start") {
    game.screen = "start";
    return game;
  }
  if (shot === "play") {
    game.screen = "play";
    const chain = buildChain(game.board, seed, 4);
    acceptChain(game, chain);
    game.timeLeft = 47;
    // A half-typed next word, so the board glows mid-play.
    if (game.lastLetter) {
      const pool = shuffledWords(seed + 5);
      for (const word of pool) {
        if (word[0] !== game.lastLetter.toLowerCase()) continue;
        if (word.length < 4) continue;
        if (findTilesForWord(game.board, word) === null) continue;
        for (const ch of word.slice(0, 3)) addLetter(game, ch);
        break;
      }
    }
    game.message = game.words.length > 0
      ? { kind: "ok", text: `+${game.words[game.words.length - 1].points} — ${game.words[game.words.length - 1].word.toUpperCase()}` }
      : null;
    return game;
  }
  if (shot === "end") {
    game.screen = "end";
    const chain = buildChain(game.board, seed, 7);
    acceptChain(game, chain);
    game.timeLeft = 0;
    game.over = true;
    game.message = null;
    return game;
  }
  return game;
}

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (!shot || !["start", "play", "end"].includes(shot)) return null;
  const seedRaw = Number(params.get("seed") ?? "1");
  const seed = Number.isFinite(seedRaw) ? Math.floor(seedRaw) : 1;
  return { shot, seed };
}
