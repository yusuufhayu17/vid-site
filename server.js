const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Handle all routes by serving index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

io.on('connection', socket => {

  socket.on('join', room => {
    socket.join(room);
    const clients = Array.from(io.sockets.adapter.rooms.get(room) || []);
    socket.emit('clients', clients.filter(id => id !== socket.id));
    socket.to(room).emit('new-user', socket.id);
  });

  socket.on('offer', data => socket.to(data.to).emit('offer', {...data, from: socket.id}));
  socket.on('answer', data => socket.to(data.to).emit('answer', data));
  socket.on('ice-candidate', data => socket.to(data.to).emit('ice-candidate', data));

  socket.on('toggle-media', data => {
    socket.to(data.room).emit('toggle-media', { id: socket.id, type: data.type, enabled: data.enabled });
  });

  socket.on('disconnecting', () => {
    const rooms = socket.rooms;
    rooms.forEach(room => {
      if(room !== socket.id) socket.to(room).emit('user-left', socket.id);
    });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));