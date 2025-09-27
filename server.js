const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

const PORT = process.env.PORT || 3000;

app.use(express.static('public'));

const games = {}; // { gameId: { players: {}, choices: {} } }

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('joinGame', ({ gameId, playerName }) => {
    if (!games[gameId]) {
      games[gameId] = { players: {}, choices: {} };
    }

    const game = games[gameId];
    const numPlayers = Object.keys(game.players).length;

    if (numPlayers >= 2) {
      socket.emit('gameFull');
      return;
    }

    game.players[socket.id] = playerName;
    socket.join(gameId);
    socket.emit('joinedGame', { playerId: socket.id, playerName });
    socket.to(gameId).emit('opponentJoined', { playerName });

    if (Object.keys(game.players).length === 2) {
      io.to(gameId).emit('startGame', {
        players: Object.values(game.players),
      });
    }

    socket.on('playerChoice', ({ choice }) => {
      game.choices[socket.id] = choice;

      if (Object.keys(game.choices).length === 2) {
        const [id1, id2] = Object.keys(game.players);
        const choice1 = game.choices[id1];
        const choice2 = game.choices[id2];

        const result = getResult(choice1, choice2);

        io.to(gameId).emit('roundResult', {
          players: [
            { name: game.players[id1], choice: choice1 },
            { name: game.players[id2], choice: choice2 },
          ],
          winner:
            result === 0
              ? null
              : result === 1
              ? game.players[id1]
              : game.players[id2],
        });

        game.choices = {}; // Reset choices for next round
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
      if (games[gameId]) {
        delete games[gameId].players[socket.id];
        delete games[gameId].choices[socket.id];
        io.to(gameId).emit('opponentLeft');
      }
    });
  });
});

function getResult(choice1, choice2) {
  // 0 = draw, 1 = player1 wins, 2 = player2 wins
  if (choice1 === choice2) return 0;
  if (
    (choice1 === 'rock' && choice2 === 'scissors') ||
    (choice1 === 'scissors' && choice2 === 'paper') ||
    (choice1 === 'paper' && choice2 === 'rock')
  ) {
    return 1;
  }
  return 2;
}

http.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});