// WORDLINK bootstrap — input, timer loop and screen wiring.
// All rules live in game.js; this file only connects them to the DOM.

import { createGame, startGame, restartGame, addLetter, addTile, removeLastLetter, clearCurrent, submitWord, tick, currentWord } from "./game.js";
import { buildBoard, renderAll, renderEnd, showMessage, floatPoints, showScreen } from "./render.js";
import { parseShot, shotState } from "./shots.js";

const START_SEED = () => (Date.now() % 2147483647) + 1;

let game = createGame(START_SEED());
let timerId = null;

function refresh() {
  renderAll(game);
  showMessage(game);
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    tick(game, 1);
    renderAll(game);
    if (game.screen === "end") {
      stopTimer();
      renderEnd(game);
      showScreen("end");
    }
  }, 1000);
}

function beginPlay(seed) {
  game = createGame(seed);
  startGame(game);
  buildBoard(game, onTileClick);
  showScreen("play");
  refresh();
  startTimer();
}

function onTileClick(index) {
  if (game.screen !== "play" || game.over) return;
  if (game.current.includes(index)) {
    // Tapping a used tile again removes it from the word.
    game.current = game.current.filter((t) => t !== index);
  } else {
    addTile(game, index);
  }
  game.message = null;
  refresh();
}

function onSubmit() {
  if (game.screen !== "play" || game.over) return;
  const result = submitWord(game);
  if (result.ok) {
    const anchor = document.querySelector("#current-word");
    floatPoints(result.points, anchor);
    game.message = { kind: "ok", text: `+${result.points} — ${result.word.toUpperCase()}  (+4s)` };
  }
  refresh();
}

function onKeyDown(event) {
  if (game.screen !== "play" || game.over) {
    if (event.key === "Enter" && game.screen === "start") {
      beginPlay(START_SEED());
    } else if (event.key === "Enter" && game.screen === "end") {
      beginPlay(START_SEED());
    }
    return;
  }
  if (/^[a-zA-Z]$/.test(event.key)) {
    if (!addLetter(game, event.key)) {
      game.message = { kind: "error", text: "Letter not on the board" };
    } else {
      game.message = null;
    }
    refresh();
  } else if (event.key === "Backspace") {
    removeLastLetter(game);
    game.message = null;
    refresh();
  } else if (event.key === "Enter") {
    onSubmit();
  } else if (event.key === "Escape") {
    clearCurrent(game);
    game.message = null;
    refresh();
  }
}

function wireButtons() {
  document.getElementById("start-button").addEventListener("click", () => beginPlay(START_SEED()));
  document.getElementById("submit-button").addEventListener("click", onSubmit);
  document.getElementById("clear-button").addEventListener("click", () => {
    clearCurrent(game);
    game.message = null;
    refresh();
  });
  document.getElementById("play-again-button").addEventListener("click", () => beginPlay(START_SEED()));
  document.addEventListener("keydown", onKeyDown);
}

function init() {
  wireButtons();
  const shot = parseShot();
  if (shot) {
    // Deterministic screenshot state: no timer, no input needed.
    game = shotState(shot.shot, shot.seed);
    buildBoard(game, onTileClick);
    showScreen(game.screen);
    refresh();
    if (game.screen === "end") renderEnd(game);
    document.body.classList.add("shot");
    return;
  }
  buildBoard(game, onTileClick);
  showScreen("start");
  refresh();
}

init();
