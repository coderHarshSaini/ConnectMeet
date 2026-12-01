import express from 'express';
import { getMeetingMessages } from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';
import { validateMeetingId } from '../middleware/security.js';

const router = express.Router();

router.use(protect);

router.get('/:meetingId', validateMeetingId, getMeetingMessages);

export default router;

