const socket = io();

const joinDiv = document.getElementById('join');
const gameDiv = document.getElementById('game');
const resultDiv = document.getElementById('result');

const playerNameInput = document.getElementById('playerName');
const gameIdInput = document.getElementById('gameId');
const joinGameBtn = document.getElementById('joinGame');
const generateGameIdBtn = document.getElementById('generateGameId');

const gameStatus = document.getElementById('gameStatus');
const joinStatus = document.getElementById('joinStatus');
const roundResult = document.getElementById('roundResult');
const playAgainBtn = document.getElementById('playAgain');

let currentGameId;
let playerName;

generateGameIdBtn.addEventListener('click', () => {
  gameIdInput.value = Math.random().toString(36).substr(2, 6).toUpperCase();
});

joinGameBtn.addEventListener('click', () => {
  playerName = playerNameInput.value.trim();
  const gameId = gameIdInput.value.trim();

  if (!playerName || !gameId) {
    joinStatus.textContent = 'Name and Game ID are required!';
    return;
  }

  currentGameId = gameId;
  socket.emit('joinGame', { gameId, playerName });
});

socket.on('joinedGame', ({ playerName }) => {
  joinStatus.textContent = 'Waiting for opponent...';
});

socket.on('opponentJoined', ({ playerName }) => {
  joinDiv.style.display = 'none';
  gameDiv.style.display = 'block';
  gameStatus.textContent = `${playerName} has joined. Make your move!`;
});

socket.on('startGame', ({ players }) => {
  gameStatus.textContent = `Game started between ${players.join(' vs ')}`;
});

document.querySelectorAll('#choices button').forEach(btn => {
  btn.addEventListener('click', () => {
    const choice = btn.getAttribute('data-choice');
    socket.emit('playerChoice', { choice });
    gameStatus.textContent = `You chose ${choice}. Waiting for opponent...`;
  });
});

socket.on('roundResult', ({ players, winner }) => {
  resultDiv.style.display = 'block';
  gameDiv.style.display = 'none';

  roundResult.innerHTML = `
    ${players[0].name} chose ${players[0].choice} <br>
    ${players[1].name} chose ${players[1].choice} <br><br>
    ${winner ? `${winner} wins! 🎉` : "It's a draw!"}
  `;
});

playAgainBtn.addEventListener('click', () => {
  resultDiv.style.display = 'none';
  gameDiv.style.display = 'block';
  gameStatus.textContent = 'Make your move!';
});

socket.on('opponentLeft', () => {
  alert('Opponent left the game.');
  location.reload();
});

socket.on('gameFull', () => {
  joinStatus.textContent = 'Game is full!';
});