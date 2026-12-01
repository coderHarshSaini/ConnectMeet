import api from './api';

export const authService = {
  // Register a new account
  register: async ({ name, email, password, profileImage, bio }) => {
    const response = await api.post('/auth/register', {
      name,
      email,
      password,
      profileImage,
      bio,
    });
    return response.data;
  },

  // Log in with email and password
  login: async ({ email, password }) => {
    const response = await api.post('/auth/login', {
      email,
      password,
    });
    return response.data;
  },

  // Fetch current user's profile with token
  getProfile: async () => {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  // Update profile details
  updateProfile: async (data) => {
    const response = await api.put('/auth/profile', data);
    return response.data;
  },
};

export default authService;

