// src/services/socket.js
import io from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';

const SOCKET_URL = 'http://192.168.1.100:5000'; // Change to your IP

class SocketService {
  constructor() {
    this.socket = null;
  }

  async connect() {
    const token = await SecureStore.getItemAsync('userToken');
    
    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id);
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.log('Socket error:', error.message);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinConversation(conversationId) {
    if (this.socket) {
      this.socket.emit('join_conversation', conversationId);
    }
  }

  leaveConversation(conversationId) {
    if (this.socket) {
      this.socket.emit('leave_conversation', conversationId);
    }
  }

  sendMessage(messageData) {
    if (this.socket) {
      this.socket.emit('send_message', messageData);
    }
  }

  onNewMessage(callback) {
    if (this.socket) {
      this.socket.on('receive_message', callback);
    }
  }

  onTyping(callback) {
    if (this.socket) {
      this.socket.on('user_typing', callback);
    }
  }

  startTyping(conversationId, username) {
    if (this.socket) {
      this.socket.emit('typing_start', { conversationId, username });
      setTimeout(() => {
        this.socket.emit('typing_stop', { conversationId, username });
      }, 2000);
    }
  }

  offNewMessage() {
    if (this.socket) {
      this.socket.off('receive_message');
    }
  }
}

export default new SocketService();