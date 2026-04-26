// src/screens/ChatScreen.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { sendMessage, getMessages } from '../services/api';
import socketService from '../services/socket';
import { getUser } from '../services/storage';

export default function ChatScreen({ route, navigation }) {
  const { conversationId, otherUser } = route.params;
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const flatListRef = useRef();

  useEffect(() => {
    loadCurrentUser();
    loadMessages();
    joinConversation();

    socketService.onNewMessage(handleNewMessage);
    socketService.onTyping(handleTyping);

    navigation.setOptions({ title: otherUser.username });

    return () => {
      socketService.leaveConversation(conversationId);
      socketService.offNewMessage();
    };
  }, []);

  const loadCurrentUser = async () => {
    const user = await getUser();
    setCurrentUser(user);
  };

  const loadMessages = async () => {
    try {
      const response = await getMessages(conversationId);
      setMessages(response.data.data);
    } catch (error) {
      console.error('Load messages error:', error);
    } finally {
      setLoading(false);
    }
  };

  const joinConversation = () => {
    socketService.joinConversation(conversationId);
  };

  const handleNewMessage = useCallback((message) => {
    if (message.conversationId === conversationId) {
      setMessages(prev => [...prev, message]);
      flatListRef.current?.scrollToEnd();
    }
  }, [conversationId]);

  const handleTyping = useCallback((data) => {
    if (data.username === otherUser.username) {
      setTyping(data.isTyping);
      setTimeout(() => setTyping(false), 2000);
    }
  }, [otherUser.username]);

  const handleSend = async () => {
    if (!inputText.trim()) return;

    setSending(true);
    const messageContent = inputText;
    setInputText('');

    try {
      const response = await sendMessage({
        conversationId,
        content: messageContent,
        type: 'text',
      });
      
      setMessages(prev => [...prev, response.data.data]);
      flatListRef.current?.scrollToEnd();
    } catch (error) {
      console.error('Send error:', error);
      setInputText(messageContent);
    } finally {
      setSending(false);
    }
  };

  const handleInputChange = (text) => {
    setInputText(text);
    socketService.startTyping(conversationId, currentUser?.username);
  };

  const renderMessage = ({ item }) => {
    const isOwnMessage = item.senderId?._id === currentUser?.id || 
                         item.senderId === currentUser?.id;
    
    return (
      <View style={[styles.messageRow, isOwnMessage ? styles.ownRow : styles.otherRow]}>
        <View style={[styles.messageBubble, isOwnMessage ? styles.ownBubble : styles.otherBubble]}>
          <Text style={[styles.messageText, isOwnMessage ? styles.ownText : styles.otherText]}>
            {item.content}
          </Text>
          <Text style={styles.messageTime}>
            {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2e7d32" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item._id}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        contentContainerStyle={styles.messagesList}
      />
      
      {typing && (
        <View style={styles.typingIndicator}>
          <Text style={styles.typingText}>{otherUser.username} is typing...</Text>
        </View>
      )}
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={handleInputChange}
          placeholder="Type a message..."
          multiline
        />
        <TouchableOpacity 
          style={[styles.sendButton, (!inputText.trim() || sending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.sendButtonText}>Send</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  messagesList: { padding: 15 },
  messageRow: { marginBottom: 10 },
  ownRow: { alignItems: 'flex-end' },
  otherRow: { alignItems: 'flex-start' },
  messageBubble: { maxWidth: '80%', padding: 10, borderRadius: 15 },
  ownBubble: { backgroundColor: '#2e7d32' },
  otherBubble: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd' },
  messageText: { fontSize: 16 },
  ownText: { color: '#fff' },
  otherText: { color: '#333' },
  messageTime: { fontSize: 10, color: '#999', marginTop: 5, alignSelf: 'flex-end' },
  typingIndicator: { paddingHorizontal: 15, paddingVertical: 5, backgroundColor: '#f0f0f0' },
  typingText: { fontSize: 12, color: '#666', fontStyle: 'italic' },
  inputContainer: { flexDirection: 'row', padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#eee', alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 8, maxHeight: 100, backgroundColor: '#f9f9f9' },
  sendButton: { backgroundColor: '#2e7d32', marginLeft: 10, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  sendButtonDisabled: { backgroundColor: '#ccc' },
  sendButtonText: { color: '#fff', fontWeight: 'bold' },
});
