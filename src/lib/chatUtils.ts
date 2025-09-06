// Utilities for anonymous chat functionality

const ANONYMOUS_NAMES = [
  'Anonymous Owl', 'Anonymous Fox', 'Anonymous Wolf', 'Anonymous Bear', 'Anonymous Eagle',
  'Anonymous Deer', 'Anonymous Lion', 'Anonymous Tiger', 'Anonymous Panda', 'Anonymous Rabbit',
  'Anonymous Dolphin', 'Anonymous Penguin', 'Anonymous Koala', 'Anonymous Elephant', 'Anonymous Giraffe',
  'Anonymous Butterfly', 'Anonymous Hummingbird', 'Anonymous Turtle', 'Anonymous Octopus', 'Anonymous Whale'
];

const ANONYMOUS_AVATARS = [
  '🦉', '🦊', '🐺', '🐻', '🦅', '🦌', '🦁', '🐅', '🐼', '🐰',
  '🐬', '🐧', '🐨', '🐘', '🦒', '🦋', '🐝', '🐢', '🐙', '🐋'
];

const CHAT_COLORS = [
  'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-pink-500', 'bg-indigo-500',
  'bg-red-500', 'bg-yellow-500', 'bg-teal-500', 'bg-orange-500', 'bg-cyan-500'
];

export function generateAnonymousIdentity(sessionId: string): { name: string; avatar: string; color: string } {
  // Use session ID to generate consistent but anonymous identity
  const hash = hashString(sessionId);
  const nameIndex = Math.abs(hash) % ANONYMOUS_NAMES.length;
  const avatarIndex = Math.abs(hash) % ANONYMOUS_AVATARS.length;
  const colorIndex = Math.abs(hash) % CHAT_COLORS.length;

  return {
    name: ANONYMOUS_NAMES[nameIndex],
    avatar: ANONYMOUS_AVATARS[avatarIndex],
    color: CHAT_COLORS[colorIndex]
  };
}

export function generateChatId(): string {
  return `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return hash;
}

export function formatChatTime(date: Date): string {
  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;
  
  return date.toLocaleDateString();
}

export function getChatExpirationTime(): Date {
  const expirationTime = new Date();
  expirationTime.setHours(expirationTime.getHours() + 48); // 48 hour expiration
  return expirationTime;
}

export function isChatExpired(chat: { expiresAt: Date }): boolean {
  return new Date() > chat.expiresAt;
}

export function truncateMessage(message: string, maxLength: number = 50): string {
  if (message.length <= maxLength) return message;
  return message.substring(0, maxLength) + '...';
}

export function validateChatMessage(content: string): { valid: boolean; error?: string } {
  if (!content || content.trim().length === 0) {
    return { valid: false, error: 'Message cannot be empty' };
  }
  
  if (content.length > 1000) {
    return { valid: false, error: 'Message too long (max 1000 characters)' };
  }
  
  return { valid: true };
}