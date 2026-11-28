let boardState = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let isGameActive = true;
let soundEnabled = true;

const scores = { X: 0, O: 0, ties: 0 };

const winningCombos = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Audio Synthesizer (Zero external dependencies)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type = "sine", duration = 0.1) {
  if (!soundEnabled || audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  if (!soundEnabled) return;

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

// Sound effects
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

function updateTurnIndicator() {
  turnIndicator.textContent = `Player ${currentPlayer}'s Turn`;
  const isX = currentPlayer === "X";
  turnDot.style.backgroundColor = isX ? "var(--cyan)" : "var(--pink)";
  turnDot.style.boxShadow = `0 0 10px ${isX ? "var(--cyan-glow)" : "var(--pink-glow)"}`;
}

function handleCellClick(e) {
  const cell = e.target;
  const index = Number(cell.dataset.index);

  if (boardState[index] !== "" || !isGameActive) return;

  boardState[index] = currentPlayer;
  cell.textContent = currentPlayer;
  cell.classList.add(currentPlayer.toLowerCase());

  if (currentPlayer === "X") playSound.moveX();
  else playSound.moveO();

  evaluateBoard();
}

function evaluateBoard() {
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
    turnIndicator.textContent = `🎉 Player ${currentPlayer} Wins!`;
    playSound.win();
    triggerConfetti();

    winningLine.forEach(i => cells[i].classList.add("winner"));
    return;
  }

  if (!boardState.includes("")) {
    isGameActive = false;
    scores.ties++;
    updateScores();
    turnIndicator.textContent = "It's a Tie!";
    playSound.tie();
    return;
  }

  currentPlayer = currentPlayer === "X" ? "O" : "X";
  updateTurnIndicator();
}

function updateScores() {
  scoreX.textContent = scores.X;
  scoreO.textContent = scores.O;
  scoreTies.textContent = scores.ties;
}

function resetGame() {
  boardState = ["", "", "", "", "", "", "", "", ""];
  isGameActive = true;
  currentPlayer = "X";
  updateTurnIndicator();
  cells.forEach(cell => {
    cell.textContent = "";
    cell.className = "cell";
  });
}

// Canvas Confetti Generator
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
  particles = Array.from({ length: 60 }, () => ({
    x: canvas.width / 2,
    y: canvas.height / 2,
    vx: (Math.random() - 0.5) * 12,
    vy: (Math.random() - 0.5) * 12 - 4,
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
    p.vy += 0.2; // gravity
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
