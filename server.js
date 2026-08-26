const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Socket.io Connection & Event Handling
io.on('connection', (socket) => {
  console.log(`⚡ New client connected: ${socket.id}`);

  // Join user to their personal notification room
  socket.on('join-user', (userId) => {
    socket.join(`user-${userId}`);
    console.log(`👤 User ${userId} joined their personal room`);
  });

  // Join a specific chat room
  socket.on('join-chat', (chatId) => {
    socket.join(`chat-${chatId}`);
    console.log(`💬 Socket ${socket.id} joined chat ${chatId}`);
  });

  // Handle incoming chat messages
  socket.on('send-message', (data) => {
    const { chatId, message, sender, receiverId } = data;
    
    // Broadcast message to everyone in the chat room except sender
    socket.to(`chat-${chatId}`).emit('new-message', {
      chatId,
      message,
      sender,
      createdAt: new Date()
    });

    // Send real-time notification to the receiver
    if (receiverId) {
      io.to(`user-${receiverId}`).emit('notification', {
        type: 'new_message',
        from: sender.name,
        message: message.length > 50 ? message.substring(0, 50) + '...' : message
      });
    }
  });

  // Handle typing indicator
  socket.on('typing', (data) => {
    const { chatId, userId, isTyping } = data;
    socket.to(`chat-${chatId}`).emit('user-typing', { userId, isTyping });
  });

  // Handle client disconnection
  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running seamlessly on port ${PORT}`);
});