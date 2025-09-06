# Anonymous Student Confession Platform - MVP Implementation Plan

## Overview
Building a privacy-focused anonymous confession platform for students with emoji reactions, real-time updates, and content moderation.

## Core Files to Create/Modify

### 1. **src/pages/Index.tsx** - Main Feed Interface
- Anonymous confession feed display
- Real-time post updates
- Emoji reaction interface
- Campus verification status
- Post creation modal trigger

### 2. **src/components/PostCard.tsx** - Individual Post Component
- Display confession content
- Show timestamp and campus
- Emoji reaction buttons with counts
- Report/flag functionality
- Character limit display

### 3. **src/components/CreatePostModal.tsx** - Post Creation Interface
- Anonymous post creation form
- Character limit (500 chars)
- Category selection
- Campus verification check
- Content filtering preview

### 4. **src/components/EmojiReactions.tsx** - Reaction System
- 6 emoji types: support, empathy, humor, applause, thoughtful, surprised
- Real-time reaction counts
- Rate limiting (50 reactions/hour)
- Visual feedback for user reactions

### 5. **src/components/CampusVerification.tsx** - Campus Verification
- Email domain verification (.edu)
- Campus selection interface
- Verification status display
- Privacy-focused verification process

### 6. **src/lib/api.ts** - API Layer (Mock Implementation)
- Session management (24-hour tokens)
- Post CRUD operations
- Emoji reaction handling
- Content moderation API calls
- Rate limiting logic

### 7. **src/lib/websocket.ts** - Real-time Updates
- WebSocket connection management
- Real-time post updates
- Live reaction count updates
- Connection status handling

### 8. **src/lib/storage.ts** - Local Storage Management
- Anonymous session tokens
- Device fingerprinting (privacy-preserving)
- Rate limiting counters
- Campus verification status

## Implementation Strategy

### Phase 1: Core UI Components
1. Update Index.tsx with main feed layout
2. Create PostCard component for displaying confessions
3. Implement CreatePostModal for anonymous posting
4. Add EmojiReactions component with 6 emoji types

### Phase 2: Data Management
5. Implement mock API layer with localStorage backend
6. Add session management and rate limiting
7. Create campus verification system
8. Implement content filtering logic

### Phase 3: Real-time Features
9. Add WebSocket simulation for real-time updates
10. Implement live reaction count updates
11. Add trending/popular post sorting
12. Final testing and polish

## Key Features to Implement

### Must-Have (P0):
- ✅ Anonymous posting (no user accounts)
- ✅ 6 emoji reaction system
- ✅ Campus verification
- ✅ Content moderation (basic filtering)
- ✅ Privacy protection (no personal data)
- ✅ Mobile-responsive design
- ✅ Real-time updates simulation
- ✅ Community reporting

### Technical Constraints:
- 500 character limit per post
- 5 posts per hour rate limit
- 50 reactions per hour rate limit
- 30-day automatic content cleanup
- No persistent user identification
- IP anonymization (simulated)

## File Structure:
```
src/
├── pages/
│   └── Index.tsx (main feed)
├── components/
│   ├── PostCard.tsx
│   ├── CreatePostModal.tsx
│   ├── EmojiReactions.tsx
│   └── CampusVerification.tsx
├── lib/
│   ├── api.ts
│   ├── websocket.ts
│   ├── storage.ts
│   └── types.ts
└── hooks/
    ├── useSession.ts
    ├── usePosts.ts
    └── useReactions.ts
```

## Privacy-First Implementation Notes:
- All data stored in localStorage (no server persistence in MVP)
- Device fingerprinting using canvas/WebGL (privacy-preserving)
- Session tokens rotate every 4 hours
- No tracking of user behavior across sessions
- Content automatically expires after 30 days
- IP addresses never stored (simulated anonymization)