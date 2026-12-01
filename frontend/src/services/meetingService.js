import api from './api';

export const meetingService = {
  // Create an instant meeting
  createInstantMeeting: async ({ title, description } = {}) => {
    const response = await api.post('/meetings/instant', {
      title,
      description,
    });
    return response.data;
  },

  // Schedule a meeting for later
  scheduleMeeting: async ({ title, description, scheduledAt, allowChat, allowScreenShare, isPrivate }) => {
    const response = await api.post('/meetings/schedule', {
      title,
      description,
      scheduledAt,
      allowChat,
      allowScreenShare,
      isPrivate,
    });
    return response.data;
  },

  // Cancel scheduled meeting (Host only)
  cancelMeeting: async (meetingId) => {
    const response = await api.post(`/meetings/${meetingId}/cancel`);
    return response.data;
  },

  // Get meeting details by meetingId
  getMeetingById: async (meetingId) => {
    const response = await api.get(`/meetings/${meetingId}`);
    return response.data;
  },

  // Join a meeting
  joinMeeting: async (meetingId) => {
    const response = await api.post(`/meetings/${meetingId}/join`);
    return response.data;
  },

  // Get user meetings (upcoming and recent)
  getUserMeetings: async () => {
    const response = await api.get('/meetings/user');
    return response.data;
  },

  // End meeting (Host only)
  endMeeting: async (meetingId) => {
    const response = await api.post(`/meetings/${meetingId}/end`);
    return response.data;
  },
};

export default meetingService;

