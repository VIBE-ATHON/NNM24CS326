// Mock API layer for the anonymous confession platform
// In production, this would connect to a real backend

import { 
  Post, 
  EmojiReaction, 
  Campus, 
  AnonymousSession, 
  CreatePostRequest, 
  AddReactionRequest,
  ContentModerationResult,
  RateLimitStatus
} from './types';
import {
  getSession,
  createSession,
  updateSession,
  getPosts,
  addPost,
  savePosts,
  getReactions,
  addReaction,
  getCampuses,
  getRateLimit,
  updateRateLimit,
  cleanupExpiredData
} from './storage';

// Content moderation using basic keyword filtering
const BLOCKED_KEYWORDS = [
  'suicide', 'kill myself', 'end it all', 'hate myself',
  'personal info', 'phone number', 'email', 'address',
  'bullying', 'harassment', 'threat', 'violence'
];

const FLAGGED_KEYWORDS = [
  'depressed', 'anxiety', 'struggling', 'overwhelmed',
  'lonely', 'stressed', 'help', 'support'
];

function moderateContent(content: string): ContentModerationResult {
  const lowerContent = content.toLowerCase();
  
  // Check for blocked content
  const hasBlockedContent = BLOCKED_KEYWORDS.some(keyword => 
    lowerContent.includes(keyword)
  );
  
  if (hasBlockedContent) {
    return {
      isApproved: false,
      confidence: 0.9,
      reasons: ['Contains potentially harmful content'],
      requiresHumanReview: true
    };
  }
  
  // Check for flagged content that needs attention
  const hasFlaggedContent = FLAGGED_KEYWORDS.some(keyword => 
    lowerContent.includes(keyword)
  );
  
  if (hasFlaggedContent) {
    return {
      isApproved: true,
      confidence: 0.7,
      reasons: ['Contains content that may need support resources'],
      requiresHumanReview: false
    };
  }
  
  return {
    isApproved: true,
    confidence: 0.95,
    reasons: [],
    requiresHumanReview: false
  };
}

// Generate content hash for duplicate detection
function generateContentHash(content: string): string {
  return btoa(content.toLowerCase().replace(/\s+/g, ' ').trim()).slice(0, 16);
}

// API functions
export class ConfessionAPI {
  
  // Session management
  static async getOrCreateSession(campusId?: string): Promise<AnonymousSession> {
    // Clean up expired data on session start
    cleanupExpiredData();
    
    let session = getSession();
    
    if (!session) {
      const campuses = getCampuses();
      const campus = campusId ? campuses.find(c => c.id === campusId) : null;
      session = createSession(campusId, campus?.name);
    }
    
    return session;
  }
  
  static async verifyCampus(email: string): Promise<{ success: boolean; campusId?: string; campusName?: string }> {
    const campuses = getCampuses();
    const domain = email.split('@')[1];
    
    const campus = campuses.find(c => c.domain === domain);
    
    if (campus) {
      updateSession({ 
        campusId: campus.id, 
        campusName: campus.name, 
        isVerified: true 
      });
      
      return {
        success: true,
        campusId: campus.id,
        campusName: campus.name
      };
    }
    
    return { success: false };
  }
  
  // Campus management
  static async getCampuses(): Promise<Campus[]> {
    return getCampuses();
  }
  
  // Post management
  static async getPosts(campusId?: string): Promise<Post[]> {
    let posts = getPosts();
    
    if (campusId) {
      posts = posts.filter(post => post.campusId === campusId);
    }
    
    // Sort by creation time (newest first)
    return posts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  
  static async createPost(request: CreatePostRequest): Promise<{ success: boolean; post?: Post; error?: string }> {
    const session = getSession();
    if (!session) {
      return { success: false, error: 'No valid session' };
    }
    
    if (!session.isVerified) {
      return { success: false, error: 'Campus verification required' };
    }
    
    // Check rate limits
    const rateLimit = getRateLimit();
    if (rateLimit.posts <= 0) {
      return { success: false, error: 'Post rate limit exceeded. Try again later.' };
    }
    
    // Content validation
    if (request.content.length > 500) {
      return { success: false, error: 'Post exceeds 500 character limit' };
    }
    
    if (request.content.trim().length < 10) {
      return { success: false, error: 'Post must be at least 10 characters long' };
    }
    
    // Content moderation
    const moderation = moderateContent(request.content);
    if (!moderation.isApproved) {
      return { 
        success: false, 
        error: 'Post violates community guidelines: ' + moderation.reasons.join(', ')
      };
    }
    
    // Check for duplicate content
    const contentHash = generateContentHash(request.content);
    const existingPosts = getPosts();
    const isDuplicate = existingPosts.some(post => 
      post.contentHash === contentHash && 
      post.campusId === request.campusId
    );
    
    if (isDuplicate) {
      return { success: false, error: 'Similar post already exists' };
    }
    
    // Create post
    const now = new Date();
    const post: Post = {
      id: crypto.randomUUID(),
      content: request.content,
      campusId: request.campusId,
      campusName: session.campusName || 'Unknown Campus',
      category: request.category,
      createdAt: now,
      expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days
      contentHash,
      moderationStatus: 'approved',
      moderationScore: moderation.confidence,
      isFlagged: moderation.requiresHumanReview,
      flagCount: 0,
      totalReactions: 0,
      reactions: {
        support: 0,
        empathy: 0,
        humor: 0,
        applause: 0,
        thoughtful: 0,
        surprised: 0
      }
    };
    
    // Save post and update session
    addPost(post);
    updateSession({ postCount: session.postCount + 1 });
    updateRateLimit(rateLimit.posts - 1, rateLimit.reactions);
    
    return { success: true, post };
  }
  
  // Reaction management
  static async addReaction(request: AddReactionRequest): Promise<{ success: boolean; error?: string }> {
    const session = getSession();
    if (!session) {
      return { success: false, error: 'No valid session' };
    }
    
    // Check rate limits
    const rateLimit = getRateLimit();
    if (rateLimit.reactions <= 0) {
      return { success: false, error: 'Reaction rate limit exceeded. Try again later.' };
    }
    
    // Check if user already reacted with this emoji
    const reactions = getReactions();
    const existingReaction = reactions.find(r => 
      r.postId === request.postId && 
      r.sessionFingerprint === session.deviceFingerprint &&
      r.emojiType === request.emojiType
    );
    
    if (existingReaction) {
      return { success: false, error: 'You already reacted with this emoji' };
    }
    
    // Create reaction
    const reaction: EmojiReaction = {
      id: crypto.randomUUID(),
      postId: request.postId,
      emojiType: request.emojiType,
      sessionFingerprint: session.deviceFingerprint,
      createdAt: new Date()
    };
    
    // Update post reaction counts
    const posts = getPosts();
    const postIndex = posts.findIndex(p => p.id === request.postId);
    
    if (postIndex === -1) {
      return { success: false, error: 'Post not found' };
    }
    
    posts[postIndex].reactions[request.emojiType]++;
    posts[postIndex].totalReactions++;
    
    // Save updates
    addReaction(reaction);
    savePosts(posts);
    updateSession({ reactionCount: session.reactionCount + 1 });
    updateRateLimit(rateLimit.posts, rateLimit.reactions - 1);
    
    return { success: true };
  }
  
  static async removeReaction(postId: string, emojiType: EmojiReaction['emojiType']): Promise<{ success: boolean; error?: string }> {
    const session = getSession();
    if (!session) {
      return { success: false, error: 'No valid session' };
    }
    
    // Find and remove reaction
    const reactions = getReactions();
    const reactionIndex = reactions.findIndex(r => 
      r.postId === postId && 
      r.sessionFingerprint === session.deviceFingerprint &&
      r.emojiType === emojiType
    );
    
    if (reactionIndex === -1) {
      return { success: false, error: 'Reaction not found' };
    }
    
    reactions.splice(reactionIndex, 1);
    
    // Update post reaction counts
    const posts = getPosts();
    const postIndex = posts.findIndex(p => p.id === postId);
    
    if (postIndex !== -1) {
      posts[postIndex].reactions[emojiType]--;
      posts[postIndex].totalReactions--;
      savePosts(posts);
    }
    
    // Save updates
    import('./storage').then(({ saveReactions }) => {
      saveReactions(reactions);
    });
    
    return { success: true };
  }
  
  // Get user's reactions for a post
  static async getUserReactions(postId: string): Promise<EmojiReaction['emojiType'][]> {
    const session = getSession();
    if (!session) return [];
    
    const reactions = getReactions();
    return reactions
      .filter(r => r.postId === postId && r.sessionFingerprint === session.deviceFingerprint)
      .map(r => r.emojiType);
  }
  
  // Rate limiting status
  static async getRateLimitStatus(): Promise<RateLimitStatus> {
    const rateLimit = getRateLimit();
    return {
      postsRemaining: rateLimit.posts,
      reactionsRemaining: rateLimit.reactions,
      resetTime: rateLimit.resetTime
    };
  }
  
  // Report post (community moderation)
  static async reportPost(postId: string, reason: string): Promise<{ success: boolean; error?: string }> {
    const posts = getPosts();
    const postIndex = posts.findIndex(p => p.id === postId);
    
    if (postIndex === -1) {
      return { success: false, error: 'Post not found' };
    }
    
    posts[postIndex].flagCount++;
    posts[postIndex].isFlagged = true;
    
    // Auto-remove posts with high flag counts
    if (posts[postIndex].flagCount >= 5) {
      posts[postIndex].moderationStatus = 'rejected';
    }
    
    savePosts(posts);
    return { success: true };
  }
}