import express from 'express';
import {
  createInstantMeeting,
  scheduleMeeting,
  getMeetingById,
  joinMeeting,
  getUserMeetings,
  endMeeting,
  cancelMeeting,
} from '../controllers/meetingController.js';
import { protect } from '../middleware/auth.js';
import { validateMeetingId, meetingCreationLimiter } from '../middleware/security.js';

const router = express.Router();

// All meeting routes require authentication
router.use(protect);

router.post('/instant', meetingCreationLimiter, createInstantMeeting);
router.post('/schedule', meetingCreationLimiter, scheduleMeeting);
router.get('/user', getUserMeetings);
router.get('/:meetingId', validateMeetingId, getMeetingById);
router.post('/:meetingId/join', validateMeetingId, joinMeeting);
router.post('/:meetingId/end', validateMeetingId, endMeeting);
router.post('/:meetingId/cancel', validateMeetingId, cancelMeeting);

export default router;

