// public/script.js
const socket = io();

const setupEl = document.getElementById('setup');
const gameEl = document.getElementById('game');

const nameInput = document.getElementById('nameInput');
const roomInput = document.getElementById('roomInput');
const createBtn = document.getElementById('createBtn');
const joinBtn = document.getElementById('joinBtn');

const roomLabel = document.getElementById('roomLabel');
const playersLabel = document.getElementById('playersLabel');
const statusEl = document.getElementById('status');
const choicesEl = document.getElementById('choices');
const choiceBtns = document.querySelectorAll('.choiceBtn');

const resultCard = document.getElementById('resultCard');
const resultText = document.getElementById('resultText');
const movesText = document.getElementById('movesText');
const playAgainBtn = document.getElementById('playAgainBtn');
const copyBtn = document.getElementById('copyBtn');
const leaveBtn = document.getElementById('leaveBtn');

let currentRoom = null;
let myName = null;
let players = [];

// helper
function showSetup() {
  setupEl.classList.remove('hidden');
  gameEl.classList.add('hidden');
}
function showGame() {
  setupEl.classList.add('hidden');
  gameEl.classList.remove('hidden');
}

async function createRoom() {
  const res = await fetch('/create-room');
  const json = await res.json();
  return json.roomId;
}

createBtn.addEventListener('click', async () => {
  createBtn.disabled = true;
  const id = await createRoom();
  roomInput.value = id;
  createBtn.disabled = false;
  joinRoom();
});

joinBtn.addEventListener('click', joinRoom);

async function joinRoom() {
  const name = nameInput.value.trim();
  const roomId = (roomInput.value || '').trim().toUpperCase();
  if (!roomId) {
    alert('Please enter a Game ID or click Create Game.');
    return;
  }
  myName = name || `Player${Math.floor(Math.random() * 9000) + 100}`;
  // emit join
  socket.emit('joinGame', { roomId, name: myName }, (resp) => {
    if (!resp || !resp.ok) {
      alert(resp?.message || 'Failed to join room');
      return;
    }
    currentRoom = roomId;
    players = resp.players || [];
    roomLabel.textContent = `Game ID: ${roomId}`;
    updatePlayersLabel();
    statusEl.textContent = players.length === 2 ? 'Opponent found — choose your move' : 'Waiting for opponent...';
    toggleChoices(players.length === 2);
    showGame();
  });
}

function updatePlayersLabel() {
  playersLabel.textContent = `Players: ${players.map(p => p.name).join(' vs ')}`;
}

function toggleChoices(show) {
  choiceBtns.forEach(btn => {
    if (show) {
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
    btn.disabled = !show;
  });
}

choiceBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const move = btn.dataset.move;
    // disable choices after picking
    toggleChoices(false);
    statusEl.textContent = `You chose ${move}. Waiting for opponent...`;
    socket.emit('playerMove', { roomId: currentRoom, move }, (ack) => {
      // ack handling if needed
    });
  });
});

socket.on('playerJoined', ({ players: pList }) => {
  // pList is array of {id, name} or similar
  players = pList;
  updatePlayersLabel();
  statusEl.textContent = players.length === 2 ? 'Opponent found — choose your move' : 'Waiting for opponent...';
  toggleChoices(players.length === 2);
});

socket.on('opponentMoved', ({ by }) => {
  // optional UI hint
  if (by) statusEl.textContent = `${by} has chosen.`;
});

socket.on('result', (payload) => {
  // payload: player1 {name,move}, player2 {name,move}, winner: name or 'draw', scores?
  resultCard.classList.remove('hidden');

  const { player1, player2, winner, scores } = payload;
  movesText.textContent = `${player1.name} -> ${player1.move}   |   ${player2.name} -> ${player2.move}`;

  if (winner === 'draw') {
    resultText.textContent = `It's a draw!`;
  } else {
    resultText.textContent = `${winner} wins!`;
  }

  // show scores if present
  if (scores && Array.isArray(scores)) {
    const scoreStr = scores.map(s => `${s.name}: ${s.score}`).join('  •  ');
    movesText.textContent += `\n\nScores: ${scoreStr}`;
  }

  // allow play again
  statusEl.textContent = 'Round finished';
});

socket.on('resetRound', () => {
  resultCard.classList.add('hidden');
  statusEl.textContent = 'Choose your move';
  toggleChoices(true);
});

socket.on('playerLeft', ({ byId }) => {
  statusEl.textContent = 'Opponent left. Waiting for new player or leave the game.';
  players = players.filter(p => p.id !== byId);
  updatePlayersLabel();
  toggleChoices(false);
});

playAgainBtn.addEventListener('click', () => {
  socket.emit('playAgain', { roomId: currentRoom });
  resultCard.classList.add('hidden');
  statusEl.textContent = 'Waiting for opponent...';
});

copyBtn.addEventListener('click', () => {
  if (!currentRoom) return;
  navigator.clipboard?.writeText(currentRoom).then(() => {
    copyBtn.textContent = 'Copied!';
    setTimeout(() => (copyBtn.textContent = 'Copy Game ID'), 1200);
  }).catch(() => alert('Copy failed'));
});

leaveBtn.addEventListener('click', () => {
  if (!currentRoom) return showSetup();
  socket.emit('leaveRoom', { roomId: currentRoom });
  currentRoom = null;
  players = [];
  showSetup();
});
