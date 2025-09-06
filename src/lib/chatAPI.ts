// Mock API for anonymous chat functionality

import { AnonymousChat, ChatMessage, CreateChatRequest, SendMessageRequest, ChatRateLimitStatus, ChatParticipant } from './chatTypes';
import { generateChatId, generateMessageId, generateAnonymousIdentity, getChatExpirationTime, validateChatMessage } from './chatUtils';

const CHAT_STORAGE_KEY = 'anonymous_chats';
const CHAT_MESSAGES_KEY = 'chat_messages';
const CHAT_RATE_LIMIT_KEY = 'chat_rate_limits';

// Simple localStorage wrapper for chat data
const ChatStorage = {
  getItem: (key: string) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
    }
  },
  removeItem: (key: string) => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('Failed to remove from localStorage:', error);
    }
  }
};

interface StoredChat {
  id: string;
  participantIds: string[];
  participantNames: string[];
  lastMessage?: StoredMessage;
  lastActivity: string;
  createdAt: string;
  expiresAt: string;
  isActive: boolean;
  messageCount: number;
  unreadCount: number;
  campusId: string;
}

interface StoredMessage {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  image?: {
    id: string;
    dataUrl: string;
    originalSize: number;
    compressedSize: number;
  };
  timestamp: string;
  isRead: boolean;
  messageType: 'text' | 'image' | 'system';
}

interface StoredRateLimit {
  messagesRemaining: number;
  chatsRemaining: number;
  resetTime: string;
}

class ChatAPI {
  // Get all active chats for current session
  async getChats(sessionId: string, campusId?: string): Promise<AnonymousChat[]> {
    await this.simulateNetworkDelay();
    
    const chats = this.getStoredChats();
    const sessionChats = chats.filter(chat => 
      chat.participantIds.includes(sessionId) &&
      (!campusId || chat.campusId === campusId) &&
      chat.isActive &&
      new Date() < chat.expiresAt
    );

    // Update unread counts
    return sessionChats.map(chat => ({
      ...chat,
      unreadCount: this.getUnreadCount(chat.id, sessionId)
    }));
  }

  // Get messages for a specific chat
  async getChatMessages(chatId: string, sessionId: string): Promise<ChatMessage[]> {
    await this.simulateNetworkDelay();
    
    const messages = this.getStoredMessages(chatId);
    
    // Mark messages as read for this session
    this.markMessagesAsRead(chatId, sessionId);
    
    return messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  // Create a new anonymous chat
  async createChat(request: CreateChatRequest, sessionId: string): Promise<{ success: boolean; chat?: AnonymousChat; error?: string }> {
    await this.simulateNetworkDelay();

    try {
      // Check rate limits
      const rateLimits = this.getRateLimitStatusSync(sessionId);
      if (rateLimits.chatsRemaining <= 0) {
        return { success: false, error: 'Chat creation limit reached. Please wait before starting new chats.' };
      }

      // Generate anonymous identity for current user
      const userIdentity = generateAnonymousIdentity(sessionId);
      
      // For now, create a chat waiting for another participant
      // In a real implementation, this would match with another user
      const chatId = generateChatId();
      const now = new Date();
      
      const chat: AnonymousChat = {
        id: chatId,
        participantIds: [sessionId],
        participantNames: [userIdentity.name],
        lastActivity: now,
        createdAt: now,
        expiresAt: getChatExpirationTime(),
        isActive: true,
        messageCount: 0,
        unreadCount: 0,
        campusId: request.campusId
      };

      // Add initial system message if provided
      if (request.initialMessage) {
        const systemMessage: ChatMessage = {
          id: generateMessageId(),
          chatId: chatId,
          senderId: 'system',
          content: `Chat started. ${userIdentity.name} is looking for someone to talk to...`,
          timestamp: now,
          isRead: false,
          messageType: 'system'
        };
        
        this.storeMessage(systemMessage);
        chat.lastMessage = systemMessage;
        chat.messageCount = 1;
      }

      // Store chat
      this.storeChat(chat);
      
      // Update rate limits
      this.updateRateLimits(sessionId, 'chat_created');

      // Simulate finding a match after a short delay
      setTimeout(() => {
        this.simulateChatMatch(chatId, sessionId);
      }, 2000 + Math.random() * 3000);

      return { success: true, chat };
    } catch (error) {
      console.error('Failed to create chat:', error);
      return { success: false, error: 'Failed to create chat' };
    }
  }

  // Send a message in a chat
  async sendMessage(request: SendMessageRequest, sessionId: string): Promise<{ success: boolean; message?: ChatMessage; error?: string }> {
    await this.simulateNetworkDelay();

    try {
      // Validate message
      if (request.content) {
        const validation = validateChatMessage(request.content);
        if (!validation.valid) {
          return { success: false, error: validation.error };
        }
      }

      // Check rate limits
      const rateLimits = this.getRateLimitStatusSync(sessionId);
      if (rateLimits.messagesRemaining <= 0) {
        return { success: false, error: 'Message limit reached. Please wait before sending more messages.' };
      }

      // Get chat to verify participation
      const chat = this.getStoredChats().find(c => c.id === request.chatId);
      if (!chat || !chat.participantIds.includes(sessionId)) {
        return { success: false, error: 'Chat not found or access denied' };
      }

      if (!chat.isActive || new Date() > chat.expiresAt) {
        return { success: false, error: 'Chat has expired' };
      }

      const now = new Date();
      const message: ChatMessage = {
        id: generateMessageId(),
        chatId: request.chatId,
        senderId: sessionId,
        content: request.content || '',
        image: request.image,
        timestamp: now,
        isRead: false,
        messageType: request.image ? 'image' : 'text'
      };

      // Store message
      this.storeMessage(message);

      // Update chat
      const updatedChat = {
        ...chat,
        lastMessage: message,
        lastActivity: now,
        messageCount: chat.messageCount + 1
      };
      this.storeChat(updatedChat);

      // Update rate limits
      this.updateRateLimits(sessionId, 'message_sent');

      return { success: true, message };
    } catch (error) {
      console.error('Failed to send message:', error);
      return { success: false, error: 'Failed to send message' };
    }
  }

  // Get current rate limit status
  async getRateLimitStatus(sessionId: string): Promise<ChatRateLimitStatus> {
    await this.simulateNetworkDelay(100);
    return this.getRateLimitStatusSync(sessionId);
  }

  // Leave a chat
  async leaveChat(chatId: string, sessionId: string): Promise<{ success: boolean; error?: string }> {
    await this.simulateNetworkDelay();

    try {
      const chats = this.getStoredChats();
      const chatIndex = chats.findIndex(c => c.id === chatId);
      
      if (chatIndex === -1) {
        return { success: false, error: 'Chat not found' };
      }

      const chat = chats[chatIndex];
      
      // Remove participant
      chat.participantIds = chat.participantIds.filter(id => id !== sessionId);
      chat.participantNames = chat.participantNames.filter((_, index) => 
        chat.participantIds[index] !== sessionId
      );

      // If no participants left, deactivate chat
      if (chat.participantIds.length === 0) {
        chat.isActive = false;
      }

      chats[chatIndex] = chat;
      ChatStorage.setItem(CHAT_STORAGE_KEY, chats);

      return { success: true };
    } catch (error) {
      console.error('Failed to leave chat:', error);
      return { success: false, error: 'Failed to leave chat' };
    }
  }

  // Private helper methods
  private async simulateNetworkDelay(ms: number = 300): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, ms + Math.random() * 200));
  }

  private getStoredChats(): AnonymousChat[] {
    try {
      const stored = ChatStorage.getItem(CHAT_STORAGE_KEY);
      return stored ? (stored as StoredChat[]).map((chat: StoredChat) => ({
        ...chat,
        createdAt: new Date(chat.createdAt),
        lastActivity: new Date(chat.lastActivity),
        expiresAt: new Date(chat.expiresAt),
        lastMessage: chat.lastMessage ? {
          ...chat.lastMessage,
          timestamp: new Date(chat.lastMessage.timestamp)
        } : undefined
      })) : [];
    } catch {
      return [];
    }
  }

  private storeChat(chat: AnonymousChat): void {
    const chats = this.getStoredChats();
    const existingIndex = chats.findIndex(c => c.id === chat.id);
    
    if (existingIndex >= 0) {
      chats[existingIndex] = chat;
    } else {
      chats.push(chat);
    }
    
    ChatStorage.setItem(CHAT_STORAGE_KEY, chats);
  }

  private getStoredMessages(chatId: string): ChatMessage[] {
    try {
      const allMessages = ChatStorage.getItem(CHAT_MESSAGES_KEY) || {};
      const chatMessages = (allMessages as Record<string, StoredMessage[]>)[chatId] || [];
      return chatMessages.map((msg: StoredMessage) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }));
    } catch {
      return [];
    }
  }

  private storeMessage(message: ChatMessage): void {
    const allMessages = ChatStorage.getItem(CHAT_MESSAGES_KEY) || {};
    const messagesRecord = allMessages as Record<string, StoredMessage[]>;
    if (!messagesRecord[message.chatId]) {
      messagesRecord[message.chatId] = [];
    }
    messagesRecord[message.chatId].push({
      ...message,
      timestamp: message.timestamp.toISOString()
    });
    ChatStorage.setItem(CHAT_MESSAGES_KEY, messagesRecord);
  }

  private markMessagesAsRead(chatId: string, sessionId: string): void {
    const allMessages = ChatStorage.getItem(CHAT_MESSAGES_KEY) || {};
    const messagesRecord = allMessages as Record<string, StoredMessage[]>;
    const chatMessages = messagesRecord[chatId] || [];
    
    chatMessages.forEach((msg: StoredMessage) => {
      if (msg.senderId !== sessionId) {
        msg.isRead = true;
      }
    });
    
    ChatStorage.setItem(CHAT_MESSAGES_KEY, messagesRecord);
  }

  private getUnreadCount(chatId: string, sessionId: string): number {
    const messages = this.getStoredMessages(chatId);
    return messages.filter(msg => msg.senderId !== sessionId && !msg.isRead).length;
  }

  private getRateLimitStatusSync(sessionId: string): ChatRateLimitStatus {
    const stored = ChatStorage.getItem(CHAT_RATE_LIMIT_KEY) || {};
    const storedRecord = stored as Record<string, StoredRateLimit>;
    const userLimits = storedRecord[sessionId];
    
    if (!userLimits || new Date() > new Date(userLimits.resetTime)) {
      // Reset limits
      const resetTime = new Date();
      resetTime.setHours(resetTime.getHours() + 1);
      
      const newLimits = {
        messagesRemaining: 100, // 100 messages per hour
        chatsRemaining: 5, // 5 new chats per hour
        resetTime
      };
      
      storedRecord[sessionId] = {
        ...newLimits,
        resetTime: resetTime.toISOString()
      };
      ChatStorage.setItem(CHAT_RATE_LIMIT_KEY, storedRecord);
      return newLimits;
    }
    
    return {
      ...userLimits,
      resetTime: new Date(userLimits.resetTime)
    };
  }

  private updateRateLimits(sessionId: string, action: 'message_sent' | 'chat_created'): void {
    const stored = ChatStorage.getItem(CHAT_RATE_LIMIT_KEY) || {};
    const storedRecord = stored as Record<string, StoredRateLimit>;
    const userLimits = storedRecord[sessionId] || this.getRateLimitStatusSync(sessionId);
    
    if (action === 'message_sent') {
      userLimits.messagesRemaining = Math.max(0, userLimits.messagesRemaining - 1);
    } else if (action === 'chat_created') {
      userLimits.chatsRemaining = Math.max(0, userLimits.chatsRemaining - 1);
    }
    
    storedRecord[sessionId] = userLimits;
    ChatStorage.setItem(CHAT_RATE_LIMIT_KEY, storedRecord);
  }

  private simulateChatMatch(chatId: string, sessionId: string): void {
    // Simulate another user joining the chat
    const chats = this.getStoredChats();
    const chat = chats.find(c => c.id === chatId);
    
    if (!chat || !chat.isActive) return;

    // Generate identity for the "matched" user
    const matchedUserId = `matched_${Date.now()}`;
    const matchedIdentity = generateAnonymousIdentity(matchedUserId);
    
    // Update chat with matched participant
    chat.participantIds.push(matchedUserId);
    chat.participantNames.push(matchedIdentity.name);
    
    // Add system message about match
    const matchMessage: ChatMessage = {
      id: generateMessageId(),
      chatId: chatId,
      senderId: 'system',
      content: `${matchedIdentity.name} joined the chat. You can now start talking!`,
      timestamp: new Date(),
      isRead: false,
      messageType: 'system'
    };
    
    this.storeMessage(matchMessage);
    chat.lastMessage = matchMessage;
    chat.messageCount++;
    
    this.storeChat(chat);
  }
}

export const ChatAPIInstance = new ChatAPI();