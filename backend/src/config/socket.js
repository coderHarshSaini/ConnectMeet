import { Server } from 'socket.io';
import { registerSignalingHandlers } from '../socket/handlers/signalingHandler.js';
import { registerChatHandlers } from '../socket/handlers/chatHandler.js';

let ioInstance = null;

export const initSocket = (httpServer, clientUrl) => {
  const io = new Server(httpServer, {
    cors: {
      origin: [clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`🔌 [Socket.io] Client connected: ${socket.id}`);

    // Ping / Pong test event for phase verification
    socket.on('ping-check', (data) => {
      socket.emit('pong-check', {
        message: 'Socket.io signaling connection active',
        received: data,
        timestamp: new Date().toISOString(),
      });
    });

    // Register WebRTC signaling handlers
    registerSignalingHandlers(io, socket);

    // Register In-Meeting Chat handlers
    registerChatHandlers(io, socket);

    socket.on('disconnect', (reason) => {
      console.log(`❌ [Socket.io] Client disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!ioInstance) {
    throw new Error('Socket.io has not been initialized yet!');
  }
  return ioInstance;
};
