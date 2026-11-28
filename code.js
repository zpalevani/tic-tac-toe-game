// ---------- Game setup ----------

// Every set of three cells that counts as a win (cells are numbered 0-8, left to right, top to bottom)
const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],            // diagonals
];

const STORAGE_KEY = "neon-tic-tac-toe";
const BOT_THINK_TIME_MS = 450;

const boardElement = document.getElementById("board");
const statusElement = document.getElementById("status");
const winLineElement = document.getElementById("win-line");
const difficultyGroup = document.getElementById("difficulty-group");
const soundToggle = document.getElementById("sound-toggle");

let cells = Array(9).fill(null);
let currentPlayer = "X";
let roundStarter = "X";
let isRoundOver = false;
let isBotThinking = false;

// Saved between visits so the score survives a page refresh
const savedState = loadSavedState();
let mode = savedState.mode;
let difficulty = savedState.difficulty;
let soundOn = savedState.soundOn;
let scores = savedState.scores;

function loadSavedState() {
  const defaults = {
    mode: "bot",
    difficulty: "smart",
    soundOn: true,
    scores: {
      bot: { X: 0, O: 0, draw: 0 },
      friend: { X: 0, O: 0, draw: 0 },
    },
  };
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return stored ? { ...defaults, ...stored } : defaults;
  } catch {
    // Storage can be blocked (private mode) or corrupted — just start fresh
    return defaults;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode, difficulty, soundOn, scores }));
  } catch {
    // Not being able to save is fine; the game still works
  }
}

// ---------- Drawing the board ----------

function buildBoard() {
  boardElement.innerHTML = "";
  for (let index = 0; index < 9; index++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.dataset.index = index;
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", describeCell(index, null));
    cell.addEventListener("click", () => handleHumanMove(index));
    boardElement.appendChild(cell);
  }
}

function describeCell(index, mark) {
  const row = Math.floor(index / 3) + 1;
  const column = (index % 3) + 1;
  return `Row ${row}, column ${column}, ${mark ? mark : "empty"}`;
}

function markSvg(player) {
  if (player === "X") {
    return `<svg class="mark mark-x" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M20 20 L80 80"></path><path d="M80 20 L20 80"></path>
    </svg>`;
  }
  return `<svg class="mark mark-o" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="33"></circle>
  </svg>`;
}

function getCellButton(index) {
  return boardElement.children[index];
}

// ---------- Playing a move ----------

function handleHumanMove(index) {
  if (isBotThinking) return;
  if (mode === "bot" && currentPlayer === "O") return;
  placeMark(index);
}

function placeMark(index) {
  if (isRoundOver || cells[index]) return;

  cells[index] = currentPlayer;
  const cellButton = getCellButton(index);
  cellButton.innerHTML = markSvg(currentPlayer);
  cellButton.setAttribute("aria-disabled", "true");
  cellButton.setAttribute("aria-label", describeCell(index, currentPlayer));
  playTone(currentPlayer === "X" ? 520 : 390, 0.08);

  const winningLine = findWinningLine(cells);
  if (winningLine) {
    finishRound(currentPlayer, winningLine);
    return;
  }
  if (cells.every(Boolean)) {
    finishRound("draw");
    return;
  }

  currentPlayer = currentPlayer === "X" ? "O" : "X";
  updateTurnDisplay();
  maybeLetBotMove();
}

function maybeLetBotMove() {
  if (mode !== "bot" || currentPlayer !== "O" || isRoundOver) return;

  isBotThinking = true;
  statusElement.textContent = "Bot is thinking…";
  // A short pause feels more natural than an instant reply
  setTimeout(() => {
    isBotThinking = false;
    placeMark(chooseBotMove());
  }, BOT_THINK_TIME_MS);
}

function findWinningLine(board) {
  for (const line of WINNING_LINES) {
    const [first, second, third] = line;
    if (board[first] && board[first] === board[second] && board[first] === board[third]) {
      return line;
    }
  }
  return null;
}

// ---------- The bot's brain ----------

function emptyCells(board) {
  return board.map((value, index) => (value ? null : index)).filter((index) => index !== null);
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function chooseBotMove() {
  if (difficulty === "easy") return randomItem(emptyCells(cells));
  if (difficulty === "smart") return chooseSmartMove();
  return chooseGeniusMove();
}

// "Smart" plays like a decent human: win if it can, block if it must, otherwise grab good squares
function chooseSmartMove() {
  const winningMove = findMoveThatCompletesLine("O");
  if (winningMove !== null) return winningMove;

  const blockingMove = findMoveThatCompletesLine("X");
  if (blockingMove !== null) return blockingMove;

  if (!cells[4]) return 4;

  const openCorners = [0, 2, 6, 8].filter((index) => !cells[index]);
  if (openCorners.length) return randomItem(openCorners);

  return randomItem(emptyCells(cells));
}

function findMoveThatCompletesLine(player) {
  for (const index of emptyCells(cells)) {
    const testBoard = [...cells];
    testBoard[index] = player;
    if (findWinningLine(testBoard)) return index;
  }
  return null;
}

// "Genius" looks at every possible future game (minimax) and can never be beaten
function chooseGeniusMove() {
  let bestScore = -Infinity;
  let bestMoves = [];

  for (const index of emptyCells(cells)) {
    const testBoard = [...cells];
    testBoard[index] = "O";
    const score = minimax(testBoard, false, 0);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [index];
    } else if (score === bestScore) {
      bestMoves.push(index);
    }
  }
  // Picking randomly among equally good moves keeps the bot from feeling robotic
  return randomItem(bestMoves);
}

function minimax(board, isBotTurn, depth) {
  const winningLine = findWinningLine(board);
  // Winning sooner (smaller depth) scores higher, losing later scores less badly
  if (winningLine) return board[winningLine[0]] === "O" ? 10 - depth : depth - 10;
  if (board.every(Boolean)) return 0;

  const scoresForMoves = emptyCells(board).map((index) => {
    const nextBoard = [...board];
    nextBoard[index] = isBotTurn ? "O" : "X";
    return minimax(nextBoard, !isBotTurn, depth + 1);
  });

  return isBotTurn ? Math.max(...scoresForMoves) : Math.min(...scoresForMoves);
}

// ---------- End of a round ----------

function finishRound(result, winningLine = null) {
  isRoundOver = true;
  boardElement.querySelectorAll(".cell").forEach((cell) => cell.setAttribute("aria-disabled", "true"));
  setTurnHighlight(null);

  if (result === "draw") {
    scores[mode].draw += 1;
    statusElement.textContent = "It's a draw — well matched!";
    boardElement.classList.add("is-draw");
    playTone(260, 0.25);
  } else {
    scores[mode][result] += 1;
    statusElement.textContent = winMessage(result);
    winningLine.forEach((index) => getCellButton(index).classList.add("is-winner"));
    drawWinLine(winningLine);
    playWinJingle();
    // Only celebrate with confetti when a person wins, not the bot
    if (mode === "friend" || result === "X") launchConfetti(result);
  }

  renderScores(result);
  saveState();
}

function winMessage(winner) {
  if (mode === "friend") return `Player ${winner} wins! 🎉`;
  return winner === "X" ? "You beat the bot! 🎉" : "The bot wins this one 🤖";
}

function drawWinLine(line) {
  // Center of each cell inside the 300×300 overlay
  const centerOf = (index) => ({
    x: (index % 3) * 100 + 50,
    y: Math.floor(index / 3) * 100 + 50,
  });
  const start = centerOf(line[0]);
  const end = centerOf(line[2]);
  const lineElement = winLineElement.querySelector("line");
  lineElement.setAttribute("x1", start.x);
  lineElement.setAttribute("y1", start.y);
  lineElement.setAttribute("x2", end.x);
  lineElement.setAttribute("y2", end.y);
  winLineElement.classList.add("is-visible");
}

// ---------- Display helpers ----------

function updateTurnDisplay() {
  boardElement.dataset.turn = currentPlayer;
  setTurnHighlight(currentPlayer);
  if (mode === "bot") {
    statusElement.textContent = currentPlayer === "X" ? "Your move, X" : "Bot is thinking…";
  } else {
    statusElement.textContent = `Player ${currentPlayer}'s turn`;
  }
}

function setTurnHighlight(player) {
  document.getElementById("score-card-x").classList.toggle("is-turn", player === "X");
  document.getElementById("score-card-o").classList.toggle("is-turn", player === "O");
}

function renderScores(changedKey = null) {
  const modeScores = scores[mode];
  const scoreElements = {
    X: document.getElementById("score-x"),
    O: document.getElementById("score-o"),
    draw: document.getElementById("score-draw"),
  };
  for (const key in scoreElements) {
    scoreElements[key].textContent = modeScores[key];
  }
  if (changedKey) {
    const element = scoreElements[changedKey];
    element.classList.remove("bump");
    void element.offsetWidth; // restarts the animation even if it just ran
    element.classList.add("bump");
  }

  document.getElementById("label-x").textContent = mode === "bot" ? "You (X)" : "Player X";
  document.getElementById("label-o").textContent = mode === "bot" ? "Bot (O)" : "Player O";
}

function startNewRound() {
  cells = Array(9).fill(null);
  isRoundOver = false;
  isBotThinking = false;
  // Take turns going first so nobody always has the advantage
  roundStarter = roundStarter === "X" ? "O" : "X";
  currentPlayer = roundStarter;

  buildBoard();
  boardElement.classList.remove("is-draw");
  winLineElement.classList.remove("is-visible");
  updateTurnDisplay();
  maybeLetBotMove();
}

// ---------- Settings buttons ----------

function setActiveSegment(group, activeButton) {
  group.querySelectorAll(".segment").forEach((button) => {
    const isActive = button === activeButton;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-checked", String(isActive));
  });
}

function applySettingsToButtons() {
  document.querySelectorAll("[data-mode]").forEach((button) => {
    if (button.dataset.mode === mode) setActiveSegment(button.parentElement, button);
  });
  document.querySelectorAll("[data-level]").forEach((button) => {
    if (button.dataset.level === difficulty) setActiveSegment(difficultyGroup, button);
  });
  difficultyGroup.classList.toggle("is-hidden", mode !== "bot");
  soundToggle.setAttribute("aria-pressed", String(soundOn));
  soundToggle.setAttribute("aria-label", soundOn ? "Sound on" : "Sound off");
  soundToggle.querySelector("span").textContent = soundOn ? "🔊" : "🔇";
}

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    if (mode === button.dataset.mode) return;
    mode = button.dataset.mode;
    roundStarter = "O"; // so the next round starts with X
    applySettingsToButtons();
    renderScores();
    saveState();
    startNewRound();
  });
});

document.querySelectorAll("[data-level]").forEach((button) => {
  button.addEventListener("click", () => {
    difficulty = button.dataset.level;
    applySettingsToButtons();
    saveState();
  });
});

soundToggle.addEventListener("click", () => {
  soundOn = !soundOn;
  applySettingsToButtons();
  saveState();
});

document.getElementById("new-round").addEventListener("click", startNewRound);

document.getElementById("reset-scores").addEventListener("click", () => {
  scores[mode] = { X: 0, O: 0, draw: 0 };
  renderScores();
  saveState();
});

// ---------- Keyboard play: arrow keys move between cells ----------

boardElement.addEventListener("keydown", (event) => {
  const focusedIndex = Number(document.activeElement?.dataset?.index);
  if (Number.isNaN(focusedIndex)) return;

  const moves = { ArrowUp: -3, ArrowDown: 3, ArrowLeft: -1, ArrowRight: 1 };
  if (!(event.key in moves)) return;

  event.preventDefault();
  let nextIndex = focusedIndex + moves[event.key];
  // Wrap around the edges so you never get stuck
  if (event.key === "ArrowLeft" && focusedIndex % 3 === 0) nextIndex = focusedIndex + 2;
  if (event.key === "ArrowRight" && focusedIndex % 3 === 2) nextIndex = focusedIndex - 2;
  if (nextIndex < 0) nextIndex += 9;
  if (nextIndex > 8) nextIndex -= 9;

  getCellButton(nextIndex).focus();
});

// ---------- Sound effects (made in the browser, no audio files needed) ----------

let audioContext = null;

function playTone(frequency, durationSeconds, delaySeconds = 0) {
  if (!soundOn) return;
  try {
    audioContext = audioContext || new AudioContext();
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const startTime = audioContext.currentTime + delaySeconds;

    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.15, startTime);
    volume.gain.exponentialRampToValueAtTime(0.001, startTime + durationSeconds);

    oscillator.connect(volume).connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + durationSeconds);
  } catch {
    // Some browsers block audio; the game should keep working silently
  }
}

function playWinJingle() {
  [523, 659, 784, 1047].forEach((frequency, step) => playTone(frequency, 0.18, step * 0.1));
}

// ---------- Confetti ----------

const confettiCanvas = document.getElementById("confetti");
const confettiContext = confettiCanvas.getContext("2d");
let confettiPieces = [];
let confettiAnimationId = null;

function launchConfetti(winner) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  const palette = winner === "X"
    ? ["#ff4fa3", "#ffd166", "#7b5cff", "#ffffff"]
    : ["#3ee8ff", "#ffd166", "#7b5cff", "#ffffff"];

  confettiPieces = Array.from({ length: 140 }, () => ({
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    speedX: (Math.random() - 0.5) * 16,
    speedY: Math.random() * -14 - 4,
    size: Math.random() * 7 + 4,
    spin: Math.random() * Math.PI,
    color: randomItem(palette),
  }));

  cancelAnimationFrame(confettiAnimationId);
  animateConfetti();
}

function animateConfetti() {
  confettiContext.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

  confettiPieces.forEach((piece) => {
    piece.speedY += 0.35; // gravity
    piece.x += piece.speedX;
    piece.y += piece.speedY;
    piece.spin += 0.15;

    confettiContext.save();
    confettiContext.translate(piece.x, piece.y);
    confettiContext.rotate(piece.spin);
    confettiContext.fillStyle = piece.color;
    confettiContext.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    confettiContext.restore();
  });

  confettiPieces = confettiPieces.filter((piece) => piece.y < confettiCanvas.height + 20);
  if (confettiPieces.length) {
    confettiAnimationId = requestAnimationFrame(animateConfetti);
  } else {
    confettiContext.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
}

// ---------- Start ----------

applySettingsToButtons();
renderScores();
buildBoard();
updateTurnDisplay();
