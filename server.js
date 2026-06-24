const path = require('path');
const express = require('express');
const http = require('http');
const sqlite3 = require('sqlite3').verbose();
const { Server } = require('socket.io');

const app = express();
app.set('trust proxy', 1);

app.use(express.static(path.join(__dirname)));
app.use(express.json());

const db = new sqlite3.Database(path.join(__dirname, 'chat.db'), (err) => {
  if (err) {
    console.error('Unable to open database:', err.message);
    process.exit(1);
  }
});

const createTableSql = `
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`;

db.run(createTableSql, (err) => {
  if (err) {
    console.error('Error creating messages table:', err.message);
    process.exit(1);
  }
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  db.all('SELECT username, message, created_at FROM messages ORDER BY id ASC LIMIT 200', [], (err, rows) => {
    if (err) {
      console.error('Error reading chat history:', err.message);
      return;
    }
    socket.emit('chat history', rows);
  });

  socket.on('chat message', ({ username, message }) => {
    if (typeof username !== 'string' || typeof message !== 'string') return;

    const trimmedUser = username.trim().substring(0, 50);
    const trimmedMessage = message.trim().substring(0, 1000);
    if (!trimmedUser || !trimmedMessage) return;

    const sql = 'INSERT INTO messages (username, message) VALUES (?, ?)';
    db.run(sql, [trimmedUser, trimmedMessage], function (err) {
      if (err) {
        console.error('Error saving message:', err.message);
        return;
      }

      const chatItem = {
        id: this.lastID,
        username: trimmedUser,
        message: trimmedMessage,
        created_at: new Date().toISOString(),
      };

      io.emit('chat message', chatItem);
    });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Chat server running on http://localhost:${PORT}`);
});
