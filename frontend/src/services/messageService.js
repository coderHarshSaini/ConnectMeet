import api from './api';

export const messageService = {
  // Get all messages for a specific meeting room
  getMeetingMessages: async (meetingId) => {
    const response = await api.get(`/messages/${meetingId}`);
    return response.data;
  },
};

export default messageService;

