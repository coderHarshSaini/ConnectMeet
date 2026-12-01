import Meeting from '../models/Meeting.js';
import { generateMeetingId } from '../utils/generateMeetingId.js';

// @desc    Create an instant meeting
// @route   POST /api/meetings/instant
// @access  Private
export const createInstantMeeting = async (req, res, next) => {
  try {
    const { title, description } = req.body;
    const meetingId = await generateMeetingId();

    const meeting = await Meeting.create({
      meetingId,
      title: title?.trim() || `${req.user.name}'s Meeting`,
      description: description?.trim() || '',
      host: req.user._id,
      status: 'active',
      startedAt: new Date(),
      participants: [
        {
          user: req.user._id,
          name: req.user.name,
          joinedAt: new Date(),
        },
      ],
      settings: {
        allowChat: true,
        allowScreenShare: true,
        isPrivate: false,
      },
    });

    const populatedMeeting = await Meeting.findById(meeting._id)
      .populate('host', 'name email profileImage');

    res.status(201).json({
      status: 'success',
      message: 'Instant meeting created successfully',
      meeting: populatedMeeting,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Schedule a meeting for the future
// @route   POST /api/meetings/schedule
// @access  Private
export const scheduleMeeting = async (req, res, next) => {
  try {
    const { title, description, scheduledAt, allowChat, allowScreenShare, isPrivate } = req.body;

    if (!scheduledAt) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a scheduled date and time',
      });
    }

    const meetingDate = new Date(scheduledAt);
    if (isNaN(meetingDate.getTime())) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid scheduled date format',
      });
    }

    const meetingId = await generateMeetingId();

    const meeting = await Meeting.create({
      meetingId,
      title: title?.trim() || `${req.user.name}'s Scheduled Meeting`,
      description: description?.trim() || '',
      host: req.user._id,
      status: 'scheduled',
      scheduledAt: meetingDate,
      participants: [
        {
          user: req.user._id,
          name: req.user.name,
          joinedAt: new Date(),
        },
      ],
      settings: {
        allowChat: allowChat !== undefined ? allowChat : true,
        allowScreenShare: allowScreenShare !== undefined ? allowScreenShare : true,
        isPrivate: isPrivate !== undefined ? isPrivate : false,
      },
    });

    const populatedMeeting = await Meeting.findById(meeting._id)
      .populate('host', 'name email profileImage');

    res.status(201).json({
      status: 'success',
      message: 'Meeting scheduled successfully',
      meeting: populatedMeeting,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a meeting (Host action)
// @route   POST /api/meetings/:meetingId/cancel
// @access  Private
export const cancelMeeting = async (req, res, next) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return res.status(404).json({
        status: 'error',
        message: 'Meeting not found',
      });
    }

    // Host permission check
    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the meeting host can cancel this meeting',
      });
    }

    meeting.status = 'cancelled';
    meeting.endedAt = new Date();
    await meeting.save();

    res.status(200).json({
      status: 'success',
      message: 'Meeting has been cancelled',
      meeting,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get meeting details by meetingId
// @route   GET /api/meetings/:meetingId
// @access  Private
export const getMeetingById = async (req, res, next) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({ meetingId })
      .populate('host', 'name email profileImage')
      .populate('participants.user', 'name email profileImage');

    if (!meeting) {
      return res.status(404).json({
        status: 'error',
        message: `Meeting room "${meetingId}" not found`,
      });
    }

    if (meeting.status === 'cancelled') {
      return res.status(400).json({
        status: 'error',
        message: 'This meeting has been cancelled by the host',
      });
    }

    res.status(200).json({
      status: 'success',
      meeting,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Join a meeting (registers user as participant)
// @route   POST /api/meetings/:meetingId/join
// @access  Private
export const joinMeeting = async (req, res, next) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return res.status(404).json({
        status: 'error',
        message: `Meeting "${meetingId}" not found`,
      });
    }

    if (meeting.status === 'cancelled') {
      return res.status(400).json({
        status: 'error',
        message: 'This meeting was cancelled',
      });
    }

    // Check if user is already in participants list
    const participantIndex = meeting.participants.findIndex(
      (p) => p.user.toString() === req.user._id.toString()
    );

    if (participantIndex > -1) {
      // Re-joining
      meeting.participants[participantIndex].leftAt = null;
    } else {
      // New participant
      meeting.participants.push({
        user: req.user._id,
        name: req.user.name,
        joinedAt: new Date(),
        leftAt: null,
      });
    }

    // If meeting was scheduled, activate it when first person joins
    if (meeting.status === 'scheduled') {
      meeting.status = 'active';
      meeting.startedAt = meeting.startedAt || new Date();
    }

    await meeting.save();

    const updatedMeeting = await Meeting.findById(meeting._id)
      .populate('host', 'name email profileImage')
      .populate('participants.user', 'name email profileImage');

    res.status(200).json({
      status: 'success',
      message: 'Joined meeting successfully',
      meeting: updatedMeeting,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's meetings (upcoming and recent)
// @route   GET /api/meetings/user
// @access  Private
export const getUserMeetings = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Upcoming or currently active meetings
    const upcoming = await Meeting.find({
      $or: [{ host: userId }, { 'participants.user': userId }],
      status: { $in: ['scheduled', 'active'] },
    })
      .sort({ scheduledAt: 1, createdAt: -1 })
      .populate('host', 'name email profileImage')
      .limit(10);

    // Recent past completed meetings
    const recent = await Meeting.find({
      $or: [{ host: userId }, { 'participants.user': userId }],
      status: { $in: ['completed', 'cancelled'] },
    })
      .sort({ endedAt: -1, createdAt: -1 })
      .populate('host', 'name email profileImage')
      .limit(10);

    res.status(200).json({
      status: 'success',
      upcoming,
      recent,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    End a meeting (Host action)
// @route   POST /api/meetings/:meetingId/end
// @access  Private
export const endMeeting = async (req, res, next) => {
  try {
    const { meetingId } = req.params;

    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return res.status(404).json({
        status: 'error',
        message: 'Meeting not found',
      });
    }

    // Host permission check
    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the meeting host can end the meeting for everyone',
      });
    }

    meeting.status = 'completed';
    meeting.endedAt = new Date();
    await meeting.save();

    res.status(200).json({
      status: 'success',
      message: 'Meeting has been ended by the host',
      meeting,
    });
  } catch (error) {
    next(error);
  }
};

