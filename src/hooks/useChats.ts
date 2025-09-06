import { useState, useEffect, useCallback } from 'react';
import { AnonymousChat, ChatMessage, CreateChatRequest, SendMessageRequest } from '@/lib/chatTypes';
import { ChatAPIInstance } from '@/lib/chatAPI';

export function useChats(sessionId?: string, campusId?: string) {
  const [chats, setChats] = useState<AnonymousChat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadChats = useCallback(async () => {
    if (!sessionId) return;
    
    try {
      setLoading(true);
      setError(null);
      const chatsData = await ChatAPIInstance.getChats(sessionId, campusId);
      setChats(chatsData);
    } catch (err) {
      setError('Failed to load chats');
      console.error('Error loading chats:', err);
    } finally {
      setLoading(false);
    }
  }, [sessionId, campusId]);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  const createChat = async (request: CreateChatRequest) => {
    if (!sessionId) {
      throw new Error('Session required');
    }

    const result = await ChatAPIInstance.createChat(request, sessionId);
    if (result.success) {
      await loadChats(); // Refresh chat list
    }
    return result;
  };

  const leaveChat = async (chatId: string) => {
    if (!sessionId) {
      throw new Error('Session required');
    }

    const result = await ChatAPIInstance.leaveChat(chatId, sessionId);
    if (result.success) {
      await loadChats(); // Refresh chat list
    }
    return result;
  };

  return {
    chats,
    loading,
    error,
    createChat,
    leaveChat,
    refreshChats: loadChats
  };
}

export function useChatMessages(chatId: string, sessionId?: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    if (!sessionId || !chatId) return;
    
    try {
      setLoading(true);
      setError(null);
      const messagesData = await ChatAPIInstance.getChatMessages(chatId, sessionId);
      setMessages(messagesData);
    } catch (err) {
      setError('Failed to load messages');
      console.error('Error loading messages:', err);
    } finally {
      setLoading(false);
    }
  }, [chatId, sessionId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const sendMessage = async (request: SendMessageRequest) => {
    if (!sessionId) {
      throw new Error('Session required');
    }

    const result = await ChatAPIInstance.sendMessage(request, sessionId);
    if (result.success && result.message) {
      // Optimistically add message to local state
      setMessages(prev => [...prev, result.message!]);
    }
    return result;
  };

  return {
    messages,
    loading,
    error,
    sendMessage,
    refreshMessages: loadMessages
  };
}