// Core data types for the anonymous confession platform

export interface PostImage {
  id: string;
  dataUrl: string;
  originalSize: number;
  compressedSize: number;
  uploadedAt: Date;
}

export interface Post {
  id: string;
  content: string;
  campusId: string;
  campusName: string;
  category: 'general' | 'academic' | 'social' | 'mental-health' | 'relationships';
  createdAt: Date;
  expiresAt: Date;
  contentHash: string;
  moderationStatus: 'approved' | 'pending' | 'rejected';
  moderationScore: number;
  isFlagged: boolean;
  flagCount: number;
  totalReactions: number;
  image?: PostImage; // Optional image attachment
  reactions: {
    support: number;
    empathy: number;
    humor: number;
    applause: number;
    thoughtful: number;
    surprised: number;
  };
}

export interface EmojiReaction {
  id: string;
  postId: string;
  emojiType: 'support' | 'empathy' | 'humor' | 'applause' | 'thoughtful' | 'surprised';
  sessionFingerprint: string;
  createdAt: Date;
}

export interface Campus {
  id: string;
  name: string;
  domain: string;
  isActive: boolean;
  createdAt: Date;
}

export interface AnonymousSession {
  id: string;
  sessionToken: string;
  deviceFingerprint: string;
  campusId: string | null;
  campusName: string | null;
  ipHash: string;
  createdAt: Date;
  expiresAt: Date;
  lastActivity: Date;
  postCount: number;
  reactionCount: number;
  isVerified: boolean;
}

export interface CreatePostRequest {
  content: string;
  category: Post['category'];
  campusId: string;
  image?: PostImage;
}

export interface AddReactionRequest {
  postId: string;
  emojiType: EmojiReaction['emojiType'];
}

export interface WebSocketEventData {
  status?: string;
  postId?: string;
  emojiType?: string;
  newCount?: number;
  trendingPosts?: Post[];
}

export interface WebSocketEvent {
  type: 'new_post' | 'post_updated' | 'reaction_added' | 'post_removed' | 'trending_update' | 'connection' | 'disconnection';
  data: Post | WebSocketEventData;
  timestamp: Date;
}

export interface RateLimitStatus {
  postsRemaining: number;
  reactionsRemaining: number;
  resetTime: Date;
}

export interface ContentModerationResult {
  isApproved: boolean;
  confidence: number;
  reasons: string[];
  requiresHumanReview: boolean;
}