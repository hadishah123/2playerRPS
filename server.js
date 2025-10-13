// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const shortid = require('shortid');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const server = http.createServer(app);
const io = new Server(server);

// In-memory rooms store
// Structure: {
//   roomId: {
//     players: [{ id: socketId, name, move, score }],
//     createdAt: timestamp
//   }
// }
const rooms = {};

// Utility: create short readable room id
function createRoomId() {
  // shortid generates readable ids, but you can replace with other logic
  return shortid.generate().toUpperCase().slice(0, 6);
}

// Determine winner: returns 'draw' or index of winner (0 or 1)
function decideWinner(moveA, moveB) {
  if (moveA === moveB) return 'draw';
  // rules: rock beats scissor, scissor beats paper, paper beats rock
  const wins = {
    rock: 'scissor',
    scissor: 'paper',
    paper: 'rock'
  };
  return wins[moveA] === moveB ? 0 : 1;
}

// REST endpoint to create room and return id
app.get('/create-room', (req, res) => {
  let id = createRoomId();
  // ensure uniqueness (tiny chance collision)
  while (rooms[id]) id = createRoomId();
  rooms[id] = { players: [], createdAt: Date.now() };
  return res.json({ roomId: id });
});

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);

  // join or create room via joinGame event
  socket.on('joinGame', ({ roomId, name }, cb) => {
    if (!roomId) return cb && cb({ ok: false, message: 'roomId required' });

    // if room doesn't exist create it (optional)
    if (!rooms[roomId]) {
      rooms[roomId] = { players: [], createdAt: Date.now() };
    }

    const room = rooms[roomId];
    if (room.players.length >= 2) {
      return cb && cb({ ok: false, message: 'Room is full (max 2 players).' });
    }

    // Add player
    const player = { id: socket.id, name: name || `Player-${socket.id.slice(0,4)}`, move: null, score: 0 };
    room.players.push(player);
    socket.join(roomId);

    // Attach roomId to socket for easy cleanup
    socket.data.roomId = roomId;

    // Notify this player about current room state
    cb && cb({ ok: true, roomId, players: room.players.map(p => ({ name: p.name })) });

    // Notify others in the room that a player joined
    io.to(roomId).emit('playerJoined', { players: room.players.map(p => ({ id: p.id, name: p.name })) });

    console.log(`Socket ${socket.id} joined room ${roomId}`);
  });

  socket.on('playerMove', ({ roomId, move }, cb) => {
    const room = rooms[roomId];
    if (!room) return cb && cb({ ok: false, message: 'Room not found' });

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return cb && cb({ ok: false, message: 'Player not in room' });

    // validate move
    if (!['rock', 'paper', 'scissor'].includes(move)) {
      return cb && cb({ ok: false, message: 'Invalid move' });
    }

    player.move = move;

    // If both moves ready -> decide
    if (room.players.length === 2 && room.players.every(p => p.move)) {
      const p0 = room.players[0];
      const p1 = room.players[1];
      const result = decideWinner(p0.move, p1.move);

      let payload = {
        player1: { name: p0.name, move: p0.move },
        player2: { name: p1.name, move: p1.move },
        winner: null // 'draw' or player name
      };

      if (result === 'draw') {
        payload.winner = 'draw';
      } else {
        const winnerIndex = result; // 0 or 1
        room.players[winnerIndex].score++;
        payload.winner = room.players[winnerIndex].name;
        payload.scores = room.players.map(p => ({ name: p.name, score: p.score }));
      }

      // emit result to room
      io.to(roomId).emit('result', payload);

      // Reset moves for next round (scores preserved)
      room.players.forEach(p => (p.move = null));
    } else {
      // notify other player that opponent made move (optional)
      socket.to(roomId).emit('opponentMoved', { by: player.name });
    }

    cb && cb({ ok: true });
  });

  socket.on('playAgain', ({ roomId }) => {
    const room = rooms[roomId];
    if (!room) return;
    room.players.forEach(p => (p.move = null));
    io.to(roomId).emit('resetRound');
  });

  socket.on('leaveRoom', ({ roomId }) => {
    leaveAndCleanup(socket, roomId);
  });

  socket.on('disconnect', () => {
    const roomId = socket.data.roomId;
    leaveAndCleanup(socket, roomId);
    console.log('socket disconnected', socket.id);
  });

  function leaveAndCleanup(socket, roomId) {
    if (!roomId) return;
    const room = rooms[roomId];
    if (!room) return;
    room.players = room.players.filter(p => p.id !== socket.id);
    socket.leave(roomId);
    // notify remaining player
    io.to(roomId).emit('playerLeft', { byId: socket.id });
    // if room empty, delete
    if (room.players.length === 0) {
      delete rooms[roomId];
      console.log('deleted empty room', roomId);
    } else {
      // keep room (waiting for new player)
      io.to(roomId).emit('playerJoined', { players: room.players.map(p => ({ id: p.id, name: p.name })) });
    }
  }
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
