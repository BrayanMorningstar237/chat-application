// src/screens/ConversationListScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { getConversations, getAllUsers } from '../services/api';
import socketService from '../services/socket';
import { getUser } from '../services/storage';

export default function ConversationListScreen({ navigation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const loadConversations = async () => {
    try {
      const response = await getConversations();
      setConversations(response.data.data);
    } catch (error) {
      console.error('Load conversations error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadCurrentUser = async () => {
    const user = await getUser();
    setCurrentUser(user);
  };

  useEffect(() => {
    loadCurrentUser();
    loadConversations();

    // Listen for new messages
    socketService.onNewMessage((message) => {
      loadConversations(); // Refresh list on new message
    });

    return () => {
      socketService.offNewMessage();
    };
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadConversations();
  }, []);

  const getOtherParticipant = (conversation) => {
    const other = conversation.participants.find(
      p => p.userId._id !== currentUser?.id
    );
    return other?.userId || { username: 'Unknown' };
  };

  const getLastMessageTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const renderConversation = ({ item }) => {
    const otherUser = getOtherParticipant(item);
    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => navigation.navigate('Chat', { 
          conversationId: item._id, 
          otherUser: otherUser 
        })}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {otherUser.username?.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.conversationInfo}>
          <Text style={styles.conversationName}>{otherUser.username}</Text>
          <Text style={styles.lastMessage} numberOfLines={1}>
            {item.lastMessage || 'No messages yet'}
          </Text>
        </View>
        <Text style={styles.timestamp}>
          {getLastMessageTime(item.lastMessageAt)}
        </Text>
      </TouchableOpacity>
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
    <View style={styles.container}>
      <FlatList
        data={conversations}
        renderItem={renderConversation}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No conversations yet</Text>
            <TouchableOpacity 
              style={styles.newChatButton}
              onPress={() => navigation.navigate('NewChat')}
            >
              <Text style={styles.newChatText}>Start a New Chat</Text>
            </TouchableOpacity>
          </View>
        }
      />
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => navigation.navigate('NewChat')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  conversationItem: { flexDirection: 'row', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#2e7d32', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  conversationInfo: { flex: 1 },
  conversationName: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  lastMessage: { fontSize: 14, color: '#666' },
  timestamp: { fontSize: 12, color: '#999' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  emptyText: { fontSize: 16, color: '#999', marginBottom: 20 },
  newChatButton: { backgroundColor: '#2e7d32', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  newChatText: { color: '#fff', fontWeight: 'bold' },
  fab: { position: 'absolute', bottom: 20, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#2e7d32', justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84 },
  fabText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
});
