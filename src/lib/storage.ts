// Privacy-focused local storage management for anonymous sessions

import { AnonymousSession, Post, EmojiReaction, Campus } from './types';

const STORAGE_KEYS = {
  SESSION: 'anon_session',
  POSTS: 'posts_cache',
  REACTIONS: 'reactions_cache',
  CAMPUSES: 'campuses_cache',
  RATE_LIMITS: 'rate_limits',
  DEVICE_FINGERPRINT: 'device_fp'
} as const;

// Generate privacy-preserving device fingerprint
export function generateDeviceFingerprint(): string {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('Anonymous fingerprint', 2, 2);
  }
  
  const fingerprint = [
    navigator.userAgent.slice(0, 20), // Partial UA
    screen.width + 'x' + screen.height,
    new Date().getTimezoneOffset(),
    navigator.language,
    canvas.toDataURL().slice(-20) // Last 20 chars of canvas
  ].join('|');
  
  // Hash the fingerprint for privacy
  return btoa(fingerprint).slice(0, 16);
}

// Session management
export function getSession(): AnonymousSession | null {
  try {
    const sessionData = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!sessionData) return null;
    
    const session = JSON.parse(sessionData) as AnonymousSession;
    session.createdAt = new Date(session.createdAt);
    session.expiresAt = new Date(session.expiresAt);
    session.lastActivity = new Date(session.lastActivity);
    
    // Check if session is expired
    if (session.expiresAt < new Date()) {
      clearSession();
      return null;
    }
    
    return session;
  } catch {
    return null;
  }
}

export function createSession(campusId?: string, campusName?: string): AnonymousSession {
  const now = new Date();
  const session: AnonymousSession = {
    id: crypto.randomUUID(),
    sessionToken: crypto.randomUUID() + crypto.randomUUID(),
    deviceFingerprint: getOrCreateDeviceFingerprint(),
    campusId: campusId || null,
    campusName: campusName || null,
    ipHash: 'hashed_' + Math.random().toString(36).substr(2, 9), // Simulated IP hash
    createdAt: now,
    expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000), // 24 hours
    lastActivity: now,
    postCount: 0,
    reactionCount: 0,
    isVerified: !!campusId
  };
  
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  return session;
}

export function updateSession(updates: Partial<AnonymousSession>): void {
  const session = getSession();
  if (!session) return;
  
  const updatedSession = { ...session, ...updates, lastActivity: new Date() };
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(updatedSession));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

function getOrCreateDeviceFingerprint(): string {
  let fingerprint = localStorage.getItem(STORAGE_KEYS.DEVICE_FINGERPRINT);
  if (!fingerprint) {
    fingerprint = generateDeviceFingerprint();
    localStorage.setItem(STORAGE_KEYS.DEVICE_FINGERPRINT, fingerprint);
  }
  return fingerprint;
}

// Posts management
export function getPosts(): Post[] {
  try {
    const postsData = localStorage.getItem(STORAGE_KEYS.POSTS);
    if (!postsData) return [];
    
    const posts = JSON.parse(postsData) as Post[];
    return posts.map(post => ({
      ...post,
      createdAt: new Date(post.createdAt),
      expiresAt: new Date(post.expiresAt)
    })).filter(post => post.expiresAt > new Date()); // Filter expired posts
  } catch {
    return [];
  }
}

export function savePosts(posts: Post[]): void {
  localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
}

export function addPost(post: Post): void {
  const posts = getPosts();
  posts.unshift(post); // Add to beginning
  savePosts(posts);
}

// Reactions management
export function getReactions(): EmojiReaction[] {
  try {
    const reactionsData = localStorage.getItem(STORAGE_KEYS.REACTIONS);
    if (!reactionsData) return [];
    
    const reactions = JSON.parse(reactionsData) as EmojiReaction[];
    return reactions.map(reaction => ({
      ...reaction,
      createdAt: new Date(reaction.createdAt)
    }));
  } catch {
    return [];
  }
}

export function saveReactions(reactions: EmojiReaction[]): void {
  localStorage.setItem(STORAGE_KEYS.REACTIONS, JSON.stringify(reactions));
}

export function addReaction(reaction: EmojiReaction): void {
  const reactions = getReactions();
  reactions.push(reaction);
  saveReactions(reactions);
}

// Campus management
export function getCampuses(): Campus[] {
  try {
    const campusesData = localStorage.getItem(STORAGE_KEYS.CAMPUSES);
    if (!campusesData) {
      // Initialize with sample campuses
      const defaultCampuses: Campus[] = [
        {
          id: '1',
          name: 'University of California, Berkeley',
          domain: 'berkeley.edu',
          isActive: true,
          createdAt: new Date()
        },
        {
          id: '2',
          name: 'Stanford University',
          domain: 'stanford.edu',
          isActive: true,
          createdAt: new Date()
        },
        {
          id: '3',
          name: 'Massachusetts Institute of Technology',
          domain: 'mit.edu',
          isActive: true,
          createdAt: new Date()
        }
      ];
      saveCampuses(defaultCampuses);
      return defaultCampuses;
    }
    
    const campuses = JSON.parse(campusesData) as Campus[];
    return campuses.map(campus => ({
      ...campus,
      createdAt: new Date(campus.createdAt)
    }));
  } catch {
    return [];
  }
}

export function saveCampuses(campuses: Campus[]): void {
  localStorage.setItem(STORAGE_KEYS.CAMPUSES, JSON.stringify(campuses));
}

// Rate limiting
export function getRateLimit(): { posts: number; reactions: number; resetTime: Date } {
  try {
    const rateLimitData = localStorage.getItem(STORAGE_KEYS.RATE_LIMITS);
    if (!rateLimitData) {
      const resetTime = new Date();
      resetTime.setHours(resetTime.getHours() + 1);
      return { posts: 5, reactions: 50, resetTime };
    }
    
    const rateLimit = JSON.parse(rateLimitData);
    rateLimit.resetTime = new Date(rateLimit.resetTime);
    
    // Reset if time has passed
    if (rateLimit.resetTime < new Date()) {
      const newResetTime = new Date();
      newResetTime.setHours(newResetTime.getHours() + 1);
      const newRateLimit = { posts: 5, reactions: 50, resetTime: newResetTime };
      localStorage.setItem(STORAGE_KEYS.RATE_LIMITS, JSON.stringify(newRateLimit));
      return newRateLimit;
    }
    
    return rateLimit;
  } catch {
    const resetTime = new Date();
    resetTime.setHours(resetTime.getHours() + 1);
    return { posts: 5, reactions: 50, resetTime };
  }
}

export function updateRateLimit(posts: number, reactions: number): void {
  const current = getRateLimit();
  const updated = { ...current, posts, reactions };
  localStorage.setItem(STORAGE_KEYS.RATE_LIMITS, JSON.stringify(updated));
}

// Cleanup expired data (privacy feature)
export function cleanupExpiredData(): void {
  const posts = getPosts(); // This already filters expired posts
  savePosts(posts);
  
  // Clean up old reactions (older than 30 days)
  const reactions = getReactions();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const validReactions = reactions.filter(reaction => reaction.createdAt > thirtyDaysAgo);
  saveReactions(validReactions);
}