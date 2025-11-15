const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname + '/public'));

let players = {};
let gameBoard = Array(9).fill(null);
let currentTurn = 'X';

io.on('connection', (socket) => {
    console.log(`Player connected: ${socket.id}`);

    // Assign player
    if (!players['X']) players['X'] = socket.id;
    else if (!players['O']) players['O'] = socket.id;

    socket.emit('playerAssignment', { symbol: getPlayerSymbol(socket.id) });
    io.emit('updateBoard', { board: gameBoard, turn: currentTurn });

    socket.on('makeMove', (index) => {
        if (gameBoard[index] === null && socket.id === players[currentTurn]) {
            gameBoard[index] = currentTurn;
            if (checkWinner(gameBoard, currentTurn)) {
                io.emit('gameOver', { winner: currentTurn });
                resetGame();
            } else if (!gameBoard.includes(null)) {
                io.emit('gameOver', { winner: 'Draw' });
                resetGame();
            } else {
                currentTurn = currentTurn === 'X' ? 'O' : 'X';
                io.emit('updateBoard', { board: gameBoard, turn: currentTurn });
            }
        }
    });

    socket.on('disconnect', () => {
        console.log(`Player disconnected: ${socket.id}`);
        if (players['X'] === socket.id) players['X'] = null;
        if (players['O'] === socket.id) players['O'] = null;
        resetGame();
        io.emit('updateBoard', { board: gameBoard, turn: currentTurn });
    });
});

function getPlayerSymbol(id) {
    return players['X'] === id ? 'X' : players['O'] === id ? 'O' : null;
}

function resetGame() {
    gameBoard = Array(9).fill(null);
    currentTurn = 'X';
}

function checkWinner(board, player) {
    const wins = [
        [0,1,2],[3,4,5],[6,7,8],
        [0,3,6],[1,4,7],[2,5,8],
        [0,4,8],[2,4,6]
    ];
    return wins.some(combo => combo.every(i => board[i] === player));
}

server.listen(3000, () => console.log('Server running on http://localhost:3000'));

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
