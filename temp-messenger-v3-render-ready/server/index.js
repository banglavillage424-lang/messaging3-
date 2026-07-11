const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const connectDB = require('../config/database');
const apiRoutes = require('./routes/api');
const webRoutes = require('./routes/web');
const User = require('./models/User');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'development' ? '*' : (process.env.CLIENT_URL || '*'),
    methods: ['GET', 'POST']
  }
});

const startServer = async () => {
  try {
    await connectDB();
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    console.error('Please set MONGODB_URI environment variable');
    process.exit(1);
  }

  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  }));
  app.use(compression());
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false
  });
  app.use('/api/', limiter);

  app.use(express.static(path.join(__dirname, '../public')));
  app.use('/api', apiRoutes);
  app.use('/', webRoutes);

  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
  });

  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);
    let userId = null;

    socket.on('authenticate', async ({ userId: id, token }) => {
      try {
        const user = await User.findById(id);
        if (!user) return;
        userId = id;
        socket.userId = userId;
        await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
        socket.join(`user:${userId}`);

        const onlineUsers = await User.find({ isOnline: true, _id: { $ne: userId } }, 'username avatar');
        socket.emit('online_users', onlineUsers);
        socket.broadcast.emit('user_online', { userId, username: user.username, avatar: user.avatar });
      } catch (err) {
        console.error('Socket auth error:', err.message);
      }
    });

    socket.on('private_message', async ({ recipient, content, type = 'text' }) => {
      try {
        const message = new Message({ sender: socket.userId, recipient, content, type });
        await message.save();
        await message.populate('sender', 'username avatar');
        const recipientSockets = await io.in(`user:${recipient}`).fetchSockets();
        if (recipientSockets.length) io.to(`user:${recipient}`).emit('new_message', message);
        socket.emit('message_sent', message);
        socket.emit('new_message', message);
      } catch (err) {
        socket.emit('message_error', { error: 'Failed to send message' });
      }
    });

    socket.on('typing', async ({ recipient, isTyping }) => {
      try {
        const user = await User.findById(socket.userId);
        io.to(`user:${recipient}`).emit('user_typing', { userId: socket.userId, username: user?.username, isTyping });
      } catch (err) {
        console.error('Typing error:', err.message);
      }
    });

    socket.on('message_read', async ({ messageIds }) => {
      try {
        await Message.updateMany({ _id: { $in: messageIds }, recipient: socket.userId }, { isRead: true, readAt: new Date() });
      } catch (err) {
        console.error('Message read error:', err.message);
      }
    });

    socket.on('disconnect', async () => {
      console.log('Client disconnected:', socket.id);
      if (socket.userId) {
        try {
          await User.findByIdAndUpdate(socket.userId, { isOnline: false, lastSeen: new Date() });
          socket.broadcast.emit('user_offline', socket.userId);
        } catch (err) {
          console.error('Disconnect error:', err.message);
        }
      }
    });
  });

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Visit http://localhost:${PORT}`);
  });
};

startServer();

module.exports = { app, server, io };