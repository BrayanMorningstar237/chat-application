// src/services/api.js
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Use your computer's local IP address (not localhost)
// For physical device testing, use: http://YOUR_COMPUTER_IP:5000
const API_URL = 'http://192.168.1.100:5000/api'; // Change to your IP

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth APIs
export const register = (userData) => api.post('/auth/register', userData);
export const login = (credentials) => api.post('/auth/login', credentials);
export const getMe = () => api.get('/auth/me');
export const updateProfile = (data) => api.put('/auth/profile', data);

// Conversation APIs
export const createConversation = (targetUserId) => api.post('/conversations/direct', { targetUserId });
export const getConversations = () => api.get('/conversations');
export const getConversationById = (id) => api.get(`/conversations/${id}`);

// Message APIs
export const sendMessage = (messageData) => api.post('/messages', messageData);
export const getMessages = (conversationId, limit = 50) => 
  api.get(`/messages/${conversationId}?limit=${limit}`);

// User APIs
export const getAllUsers = () => api.get('/users');

export default api;
