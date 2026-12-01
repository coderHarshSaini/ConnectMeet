// In-memory room tracking: roomId -> { users: Map(socketId -> userData), presenter: null }
const rooms = new Map();
// Socket to room lookup: socketId -> roomId
const socketToRoom = new Map();

export const registerSignalingHandlers = (io, socket) => {
  // 1. User joins meeting room
  socket.on('join-meeting', ({ roomId, user, isMuted = false, isVideoOff = false }) => {
    if (!roomId) return;

    socket.join(roomId);
    socketToRoom.set(socket.id, roomId);

    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        users: new Map(),
        presenter: null,
      });
    }

    const roomData = rooms.get(roomId);
    const roomUsers = roomData.users;

    // Get list of existing peers in this room (excluding self)
    const existingUsers = [];
    roomUsers.forEach((userData, peerSocketId) => {
      if (peerSocketId === socket.id) return;
      existingUsers.push({
        socketId: peerSocketId,
        user: userData.user,
        isMuted: userData.isMuted || false,
        isVideoOff: userData.isVideoOff || false,
      });
    });

    // Store new user in room
    roomUsers.set(socket.id, {
      user: user || { _id: socket.id, name: 'Guest' },
      isMuted: Boolean(isMuted),
      isVideoOff: Boolean(isVideoOff),
    });

    console.log(`👤 [WebRTC Signaling] ${user?.name || socket.id} joined room "${roomId}" (Total peers: ${roomUsers.size})`);

    // Send existing peers list and current presenter (if any) to joining user
    socket.emit('all-users', existingUsers);
    if (roomData.presenter) {
      socket.emit('screen-share-started', roomData.presenter);
    }

    // Notify all existing peers in the room about the newly joined user
    socket.to(roomId).emit('user-joined', {
      socketId: socket.id,
      user: user || { _id: socket.id, name: 'Guest' },
      isMuted: Boolean(isMuted),
      isVideoOff: Boolean(isVideoOff),
    });
  });

  // 2. Relay SDP Offer
  socket.on('offer', ({ target, sdp, callerUser }) => {
    io.to(target).emit('offer', {
      callerId: socket.id,
      callerUser,
      sdp,
    });
  });

  // 3. Relay SDP Answer
  socket.on('answer', ({ target, sdp }) => {
    io.to(target).emit('answer', {
      responderId: socket.id,
      sdp,
    });
  });

  // 4. Relay ICE Candidate
  socket.on('ice-candidate', ({ target, candidate }) => {
    io.to(target).emit('ice-candidate', {
      senderId: socket.id,
      candidate,
    });
  });

  // 5. Media track state toggles (Mute/Unmute, Camera On/Off)
  socket.on('toggle-audio', ({ roomId, isMuted }) => {
    const roomData = rooms.get(roomId);
    if (roomData && roomData.users.has(socket.id)) {
      roomData.users.get(socket.id).isMuted = isMuted;
    }
    socket.to(roomId).emit('peer-audio-toggled', {
      socketId: socket.id,
      isMuted,
    });
  });

  socket.on('toggle-video', ({ roomId, isVideoOff }) => {
    const roomData = rooms.get(roomId);
    if (roomData && roomData.users.has(socket.id)) {
      roomData.users.get(socket.id).isVideoOff = isVideoOff;
    }
    socket.to(roomId).emit('peer-video-toggled', {
      socketId: socket.id,
      isVideoOff,
    });
  });

  // 6. Screen Sharing Lifecycle Events
  socket.on('screen-share-started', ({ roomId, presenterName }) => {
    const roomData = rooms.get(roomId);
    const presenterPayload = {
      socketId: socket.id,
      presenterName: presenterName || 'Presenter',
    };

    if (roomData) {
      roomData.presenter = presenterPayload;
    }

    console.log(`🖥️ [WebRTC Screen] Screen sharing started by ${presenterName} in room "${roomId}"`);
    socket.to(roomId).emit('screen-share-started', presenterPayload);
  });

  socket.on('screen-share-stopped', ({ roomId }) => {
    const roomData = rooms.get(roomId);
    if (roomData && roomData.presenter?.socketId === socket.id) {
      roomData.presenter = null;
    }

    console.log(`🖥️ [WebRTC Screen] Screen sharing stopped by ${socket.id} in room "${roomId}"`);
    socket.to(roomId).emit('screen-share-stopped', {
      socketId: socket.id,
    });
  });

  // 7. User leaves meeting explicitly
  socket.on('leave-meeting', ({ roomId }) => {
    handleUserLeaving(io, socket, roomId);
  });

  // 8. Socket disconnects abruptly
  socket.on('disconnecting', () => {
    const roomId = socketToRoom.get(socket.id);
    if (roomId) {
      handleUserLeaving(io, socket, roomId);
    }
  });
};

function handleUserLeaving(io, socket, roomId) {
  const roomData = rooms.get(roomId);
  if (roomData) {
    const roomUsers = roomData.users;
    const userData = roomUsers.get(socket.id);
    roomUsers.delete(socket.id);

    console.log(`👋 [WebRTC Signaling] ${userData?.user?.name || socket.id} left room "${roomId}" (Remaining: ${roomUsers.size})`);

    // If leaving user was presenting screen, notify room that screen share ended
    if (roomData.presenter?.socketId === socket.id) {
      roomData.presenter = null;
      socket.to(roomId).emit('screen-share-stopped', { socketId: socket.id });
    }

    // Broadcast to remaining room participants
    socket.to(roomId).emit('user-left', {
      socketId: socket.id,
      userId: userData?.user?._id,
    });

    if (roomUsers.size === 0) {
      rooms.delete(roomId);
    }
  }

  socket.leave(roomId);
  socketToRoom.delete(socket.id);
}
