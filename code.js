let boardState = ["", "", "", "", "", "", "", "", ""];
const HUMAN_PLAYER = "X";
const BOT_PLAYER = "O";
let currentPlayer = HUMAN_PLAYER;
let isGameActive = true;
let isBotThinking = false;
let botMoveTimer = null; // kept so Restart can cancel a bot move that hasn't happened yet
let soundEnabled = true;

const scores = { X: 0, O: 0, ties: 0 };

const winningCombos = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Audio Synthesizer
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type = "sine", duration = 0.1) {
  if (!soundEnabled) return;
  if (audioCtx.state === "suspended") audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

const playSound = {
  moveX: () => playTone(540, "triangle", 0.08),
  moveO: () => playTone(360, "sine", 0.08),
  win: () => {
    [400, 500, 600, 800].forEach((freq, idx) => {
      setTimeout(() => playTone(freq, "triangle", 0.15), idx * 80);
    });
  },
  tie: () => playTone(200, "sawtooth", 0.25)
};

// DOM References
const cells = document.querySelectorAll(".cell");
const turnIndicator = document.getElementById("turn-text");
const turnDot = document.querySelector(".turn-dot");
const scoreX = document.getElementById("score-x");
const scoreO = document.getElementById("score-o");
const scoreTies = document.getElementById("score-ties");
const resetBtn = document.getElementById("reset-btn");
const soundBtn = document.getElementById("sound-btn");

function updateTurnIndicator(statusOverride = null) {
  if (statusOverride) {
    turnIndicator.textContent = statusOverride;
    return;
  }
  if (currentPlayer === HUMAN_PLAYER) {
    turnIndicator.textContent = "Your Turn (X)";
    turnDot.style.backgroundColor = "var(--cyan)";
    turnDot.style.boxShadow = "0 0 10px var(--cyan-glow)";
  } else {
    turnIndicator.textContent = "AI is thinking...";
    turnDot.style.backgroundColor = "var(--pink)";
    turnDot.style.boxShadow = "0 0 10px var(--pink-glow)";
  }
}

function handleCellClick(e) {
  const index = Number(e.target.dataset.index);

  // Prevent clicking if cell occupied, game over, or bot is making a move
  if (boardState[index] !== "" || !isGameActive || isBotThinking) return;

  makeMove(index, HUMAN_PLAYER);
  playSound.moveX();

  if (checkGameState()) return;

  // Bot Turn
  currentPlayer = BOT_PLAYER;
  isBotThinking = true;
  updateTurnIndicator();

  // Natural reaction delay for the bot
  botMoveTimer = setTimeout(() => {
    if (!isGameActive) return;
    botMove();
    playSound.moveO();
    checkGameState();
    isBotThinking = false;
  }, 450);
}

function makeMove(index, player) {
  boardState[index] = player;
  const cell = cells[index];
  cell.textContent = player;
  cell.classList.add(player.toLowerCase());
}

// Bot decision logic (Minimax with strategic depth)
function botMove() {
  const bestIndex = getBestMove(boardState);
  if (bestIndex !== null) {
    makeMove(bestIndex, BOT_PLAYER);
  }
}

function checkGameState() {
  let roundWon = false;
  let winningLine = null;

  for (const combo of winningCombos) {
    const [a, b, c] = combo;
    if (boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]) {
      roundWon = true;
      winningLine = combo;
      break;
    }
  }

  if (roundWon) {
    isGameActive = false;
    scores[currentPlayer]++;
    updateScores();

    if (currentPlayer === HUMAN_PLAYER) {
      updateTurnIndicator("🎉 You Win!");
      triggerConfetti();
    } else {
      updateTurnIndicator("🤖 AI Bot Wins!");
    }

    playSound.win();
    winningLine.forEach(i => cells[i].classList.add("winner"));
    return true;
  }

  if (!boardState.includes("")) {
    isGameActive = false;
    scores.ties++;
    updateScores();
    updateTurnIndicator("It's a Tie!");
    playSound.tie();
    return true;
  }

  currentPlayer = currentPlayer === HUMAN_PLAYER ? BOT_PLAYER : HUMAN_PLAYER;
  updateTurnIndicator();
  return false;
}

// Minimax Algorithm
function getBestMove(board) {
  let bestScore = -Infinity;
  let move = null;

  for (let i = 0; i < 9; i++) {
    if (board[i] === "") {
      board[i] = BOT_PLAYER;
      let score = minimax(board, 0, false);
      board[i] = "";
      if (score > bestScore) {
        bestScore = score;
        move = i;
      }
    }
  }
  return move;
}

function checkWinnerForMinimax(board) {
  for (const combo of winningCombos) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (!board.includes("")) return "tie";
  return null;
}

function minimax(board, depth, isMaximizing) {
  const result = checkWinnerForMinimax(board);
  if (result === BOT_PLAYER) return 10 - depth;
  if (result === HUMAN_PLAYER) return depth - 10;
  if (result === "tie") return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = BOT_PLAYER;
        let score = minimax(board, depth + 1, false);
        board[i] = "";
        bestScore = Math.max(score, bestScore);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = HUMAN_PLAYER;
        let score = minimax(board, depth + 1, true);
        board[i] = "";
        bestScore = Math.min(score, bestScore);
      }
    }
    return bestScore;
  }
}

function updateScores() {
  scoreX.textContent = scores.X;
  scoreO.textContent = scores.O;
  scoreTies.textContent = scores.ties;
}

function resetGame() {
  // Without this, a bot move still "thinking" would land on the fresh board
  clearTimeout(botMoveTimer);
  boardState = ["", "", "", "", "", "", "", "", ""];
  isGameActive = true;
  isBotThinking = false;
  currentPlayer = HUMAN_PLAYER;
  updateTurnIndicator();
  cells.forEach(cell => {
    cell.textContent = "";
    cell.className = "cell";
  });
}

// Confetti System
const canvas = document.getElementById("confetti-canvas");
const ctx = canvas.getContext("2d");
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function triggerConfetti() {
  particles = Array.from({ length: 70 }, () => ({
    x: canvas.width / 2,
    y: canvas.height / 2,
    vx: (Math.random() - 0.5) * 14,
    vy: (Math.random() - 0.5) * 14 - 3,
    size: Math.random() * 6 + 4,
    color: Math.random() > 0.5 ? "#00f2fe" : "#fe0979",
    alpha: 1
  }));
  renderParticles();
}

function renderParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach((p, idx) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25;
    p.alpha -= 0.015;

    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillRect(p.x, p.y, p.size, p.size);

    if (p.alpha <= 0) particles.splice(idx, 1);
  });

  if (particles.length > 0) requestAnimationFrame(renderParticles);
}

// Event Listeners
cells.forEach(cell => cell.addEventListener("click", handleCellClick));
resetBtn.addEventListener("click", resetGame);
soundBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = soundEnabled ? "🔊 Sound: ON" : "🔇 Sound: OFF";
});

updateTurnIndicator();
