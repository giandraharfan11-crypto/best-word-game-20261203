// WORDLINK rendering — DOM updates, tile glow, floating points and shakes.
// Reads game state only; all rules live in game.js.

const $ = (id) => document.getElementById(id);

export function buildBoard(game, onTileClick) {
  const boardEl = $("board");
  boardEl.innerHTML = "";
  game.board.forEach((letter, index) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.textContent = letter;
    tile.dataset.index = String(index);
    tile.setAttribute("aria-label", `Tile ${letter}`);
    tile.addEventListener("click", () => onTileClick(index));
    boardEl.appendChild(tile);
  });
}

export function renderTiles(game) {
  const used = new Set(game.current);
  const justAccepted = new Set(
    game.words.length > 0 ? game.words[game.words.length - 1].tiles : [],
  );
  document.querySelectorAll("#board .tile").forEach((tile) => {
    const index = Number(tile.dataset.index);
    tile.classList.toggle("used", used.has(index));
    tile.classList.toggle("last-word", justAccepted.has(index) && !used.has(index));
  });
}

export function renderCurrent(game) {
  const word = game.current.map((t) => game.board[t]).join("");
  const el = $("current-word");
  el.textContent = word || "Type a word…";
  el.classList.toggle("empty", word.length === 0);
  const hint = $("chain-hint");
  if (game.lastLetter) {
    hint.textContent = `Next word must start with ${game.lastLetter}`;
    hint.classList.add("required");
  } else {
    hint.textContent = "First word: any letter goes";
    hint.classList.remove("required");
  }
}

export function renderHud(game) {
  $("score-value").textContent = String(game.score);
  $("chain-value").textContent = String(game.chain);
  const seconds = Math.ceil(game.timeLeft);
  $("time-value").textContent = `${seconds}s`;
  const bar = $("time-bar-fill");
  bar.style.width = `${Math.max(0, Math.min(100, (game.timeLeft / 99) * 100))}%`;
  bar.classList.toggle("low", game.timeLeft <= 15);
  const timeBox = document.querySelector(".hud-box.time");
  if (timeBox) timeBox.classList.toggle("low", game.timeLeft <= 15);
  document.body.classList.toggle("time-low", game.timeLeft <= 15 && game.screen === "play");
}

export function renderWordList(game) {
  const list = $("word-list");
  list.innerHTML = "";
  const recent = game.words.slice(-8).reverse();
  for (const entry of recent) {
    const li = document.createElement("li");
    const wordSpan = document.createElement("span");
    wordSpan.className = "wl-word";
    wordSpan.textContent = entry.word.toUpperCase();
    const pts = document.createElement("span");
    pts.className = "wl-points";
    pts.textContent = `+${entry.points}`;
    li.appendChild(wordSpan);
    li.appendChild(pts);
    list.appendChild(li);
  }
  $("words-count").textContent = String(game.words.length);
}

export function renderEnd(game) {
  $("final-score").textContent = String(game.score);
  $("stat-words").textContent = String(game.words.length);
  $("stat-chain").textContent = String(game.longestChain);
  $("stat-longest").textContent = game.longestWord
    ? game.longestWord.toUpperCase()
    : "—";
  const list = $("end-word-list");
  list.innerHTML = "";
  for (const entry of game.words) {
    const li = document.createElement("li");
    li.textContent = `${entry.word.toUpperCase()}  +${entry.points}`;
    list.appendChild(li);
  }
}

export function showMessage(game) {
  const el = $("message");
  if (!game.message) {
    el.textContent = "";
    el.className = "message";
    return;
  }
  el.textContent = game.message.text;
  el.className = `message ${game.message.kind}`;
  if (game.message.kind === "error") {
    const board = $("board");
    board.classList.remove("shake");
    void board.offsetWidth; // restart the shake animation
    board.classList.add("shake");
  }
}

// A "+12" that floats up from the board and fades away.
export function floatPoints(points, anchorEl) {
  const host = $("float-layer");
  if (!host) return;
  const span = document.createElement("span");
  span.className = "float-points";
  span.textContent = `+${points}`;
  const rect = anchorEl ? anchorEl.getBoundingClientRect() : null;
  const hostRect = host.getBoundingClientRect();
  if (rect) {
    span.style.left = `${rect.left - hostRect.left + rect.width / 2}px`;
    span.style.top = `${rect.top - hostRect.top}px`;
  } else {
    span.style.left = "50%";
    span.style.top = "40%";
  }
  host.appendChild(span);
  span.addEventListener("animationend", () => span.remove());
}

export function renderAll(game) {
  renderTiles(game);
  renderCurrent(game);
  renderHud(game);
  renderWordList(game);
}

export function showScreen(name) {
  for (const screen of ["start", "play", "end"]) {
    const el = $(`screen-${screen}`);
    if (el) el.classList.toggle("active", screen === name);
  }
  document.body.dataset.screen = name;
}
