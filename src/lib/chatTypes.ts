// Chat-specific types for anonymous personal messaging

export interface ChatMessage {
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
  timestamp: Date;
  isRead: boolean;
  messageType: 'text' | 'image' | 'system';
}

export interface AnonymousChat {
  id: string;
  participantIds: string[]; // Anonymous session IDs
  participantNames: string[]; // Generated anonymous names like "Anonymous Owl", "Anonymous Fox"
  lastMessage?: ChatMessage;
  lastActivity: Date;
  createdAt: Date;
  expiresAt: Date;
  isActive: boolean;
  messageCount: number;
  unreadCount: number;
  campusId: string;
}

export interface ChatParticipant {
  id: string;
  anonymousName: string;
  anonymousAvatar: string; // Emoji or color-based avatar
  sessionId: string;
  joinedAt: Date;
  isOnline: boolean;
}

export interface CreateChatRequest {
  targetPostId?: string; // Optional: chat initiated from a post
  campusId: string;
  initialMessage?: string;
}

export interface SendMessageRequest {
  chatId: string;
  content?: string;
  image?: {
    id: string;
    dataUrl: string;
    originalSize: number;
    compressedSize: number;
  };
}

export interface ChatWebSocketEvent {
  type: 'message_received' | 'participant_joined' | 'participant_left' | 'chat_expired' | 'typing_start' | 'typing_stop';
  chatId: string;
  data: ChatMessage | ChatParticipant | { participantId: string };
  timestamp: Date;
}

export interface ChatRateLimitStatus {
  messagesRemaining: number;
  chatsRemaining: number;
  resetTime: Date;
}