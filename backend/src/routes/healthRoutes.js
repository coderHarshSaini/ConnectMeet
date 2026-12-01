import express from 'express';
import mongoose from 'mongoose';

const router = express.Router();

router.get('/', (req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const dbState = dbStates[mongoose.connection.readyState] || 'unknown';

  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    service: 'ConnectMeet Backend Services',
    version: '1.0.0',
    database: {
      type: 'MongoDB / Mongoose',
      status: dbState,
      name: mongoose.connection.name || 'pending',
    },
    webrtc: {
      signaling: 'ready',
      supportedModes: ['mesh-p2p', 'sfu-ready'],
    },
  });
});

export default router;
