// WORDLINK board — seeded RNG and the 5x5 letter grid.
// A board is 25 tiles; each tile holds one uppercase letter. Vowels are kept
// plentiful (~40%) so words are always findable.

export const BOARD_SIZE = 5;
export const TILE_COUNT = BOARD_SIZE * BOARD_SIZE;

// Small deterministic PRNG (mulberry32) so a seed always rebuilds the same board.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VOWELS = "AEIOU";
// Common letters appear more often; rare letters (Q, Z, J, X, K) stay scarce.
const CONSONANT_BAG = "BCDFGHJKLMNPQRSTVWXYZBCDFGHLMNPRSTTNRS";

export function randomLetter(rng) {
  if (rng() < 0.4) {
    return VOWELS[Math.floor(rng() * VOWELS.length)];
  }
  return CONSONANT_BAG[Math.floor(rng() * CONSONANT_BAG.length)];
}

// Build a fresh board from a numeric seed. Guarantees at least 8 vowels so the
// grid never starves the player of word endings.
export function makeBoard(seed) {
  const rng = makeRng(seed);
  const letters = [];
  for (let i = 0; i < TILE_COUNT; i++) letters.push(randomLetter(rng));
  let vowels = letters.filter((l) => VOWELS.includes(l)).length;
  let i = 0;
  while (vowels < 8 && i < TILE_COUNT) {
    if (!VOWELS.includes(letters[i])) {
      letters[i] = VOWELS[Math.floor(rng() * VOWELS.length)];
      vowels++;
    }
    i++;
  }
  return letters;
}

// Map a word (lowercase) onto unused tiles of the board, one tile per letter.
// Returns the tile indices in order, or null when the word cannot be spelled
// from this board. Greedy with backtracking over repeated letters.
export function findTilesForWord(board, word) {
  const letters = word.toUpperCase().split("");
  const used = new Array(TILE_COUNT).fill(false);
  const picked = [];
  function place(pos) {
    if (pos === letters.length) return true;
    for (let t = 0; t < TILE_COUNT; t++) {
      if (!used[t] && board[t] === letters[pos]) {
        used[t] = true;
        picked.push(t);
        if (place(pos + 1)) return true;
        picked.pop();
        used[t] = false;
      }
    }
    return false;
  }
  return place(0) ? picked : null;
}

// Row/col of a tile index, for layout and keyboard hints.
export function tileRowCol(index) {
  return { row: Math.floor(index / BOARD_SIZE), col: index % BOARD_SIZE };
}
