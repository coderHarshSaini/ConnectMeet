import Message from '../../models/Message.js';

export const registerChatHandlers = (io, socket) => {
  socket.on('send-message', async ({ roomId, message, senderName, senderId }, callback) => {
    try {
      if (!roomId || !message || !message.trim()) {
        if (callback) callback({ status: 'error', message: 'Message content and room ID are required' });
        return;
      }

      const trimmedMessage = message.trim();
      if (trimmedMessage.length > 1000) {
        if (callback) callback({ status: 'error', message: 'Message exceeds 1000 character limit' });
        return;
      }

      // Persist message in MongoDB
      const savedMessage = await Message.create({
        meetingId: roomId,
        sender: senderId || socket.id,
        senderName: senderName || 'Participant',
        message: trimmedMessage,
        timestamp: new Date(),
      });

      console.log(`💬 [Chat] [${roomId}] ${savedMessage.senderName}: ${savedMessage.message.slice(0, 30)}...`);

      // Broadcast message to everyone in the room
      io.to(roomId).emit('receive-message', {
        _id: savedMessage._id,
        meetingId: savedMessage.meetingId,
        sender: savedMessage.sender,
        senderName: savedMessage.senderName,
        message: savedMessage.message,
        timestamp: savedMessage.timestamp,
      });

      if (callback) {
        callback({ status: 'success', message: savedMessage });
      }
    } catch (error) {
      console.error('❌ [Chat Error] Failed to process message:', error);
      if (callback) {
        callback({ status: 'error', message: 'Internal server error processing message' });
      }
    }
  });
};

export default registerChatHandlers;

