import Message from '../models/Message.js';
import Meeting from '../models/Meeting.js';

// @desc    Get all messages for a specific meeting
// @route   GET /api/messages/:meetingId
// @access  Private
export const getMeetingMessages = async (req, res, next) => {
  try {
    const { meetingId } = req.params;

    // Check if meeting exists
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({
        status: 'error',
        message: `Meeting "${meetingId}" not found`,
      });
    }

    const messages = await Message.find({ meetingId })
      .sort({ timestamp: 1 })
      .limit(200);

    res.status(200).json({
      status: 'success',
      count: messages.length,
      messages,
    });
  } catch (error) {
    next(error);
  }
};

