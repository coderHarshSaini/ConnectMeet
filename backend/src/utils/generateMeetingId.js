import Meeting from '../models/Meeting.js';

export const generateMeetingId = async () => {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  const randString = (len) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');

  let isUnique = false;
  let meetingId = '';
  let attempts = 0;

  // Collision-checked generation loop
  while (!isUnique && attempts < 10) {
    meetingId = `${randString(3)}-${randString(4)}-${randString(3)}`;
    const existing = await Meeting.findOne({ meetingId });
    if (!existing) {
      isUnique = true;
    }
    attempts++;
  }

  return meetingId;
};

export default generateMeetingId;

