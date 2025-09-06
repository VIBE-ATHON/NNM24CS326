import { useState, useEffect, useCallback } from 'react';
import { Post, WebSocketEvent, PostImage } from '@/lib/types';
import { ConfessionAPI } from '@/lib/api';
import { websocket } from '@/lib/websocket';

export function usePosts(campusId?: string) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const postsData = await ConfessionAPI.getPosts(campusId);
      setPosts(postsData);
    } catch (err) {
      setError('Failed to load posts');
      console.error('Error loading posts:', err);
    } finally {
      setLoading(false);
    }
  }, [campusId]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    // Listen for real-time updates
    const handleNewPost = (event: WebSocketEvent) => {
      const newPost = event.data as Post;
      if (!campusId || newPost.campusId === campusId) {
        setPosts(prev => [newPost, ...prev]);
      }
    };

    const handlePostRemoved = (event: WebSocketEvent) => {
      const eventData = event.data as { postId: string };
      setPosts(prev => prev.filter(post => post.id !== eventData.postId));
    };

    const handleReactionUpdate = (event: WebSocketEvent) => {
      const eventData = event.data as { postId: string; emojiType: string; newCount: number };
      setPosts(prev => prev.map(post => {
        if (post.id === eventData.postId) {
          return {
            ...post,
            reactions: {
              ...post.reactions,
              [eventData.emojiType]: eventData.newCount
            },
            totalReactions: Object.values({
              ...post.reactions,
              [eventData.emojiType]: eventData.newCount
            }).reduce((sum, count) => sum + count, 0)
          };
        }
        return post;
      }));
    };

    websocket.on('new_post', handleNewPost);
    websocket.on('post_removed', handlePostRemoved);
    websocket.on('reaction_added', handleReactionUpdate);

    return () => {
      websocket.off('new_post', handleNewPost);
      websocket.off('post_removed', handlePostRemoved);
      websocket.off('reaction_added', handleReactionUpdate);
    };
  }, [campusId]);

  const createPost = async (content: string, category: Post['category'], image?: PostImage) => {
    if (!campusId) {
      throw new Error('Campus verification required');
    }

    const result = await ConfessionAPI.createPost({
      content,
      category,
      campusId,
      image
    });

    if (result.success && result.post) {
      // Broadcast to simulate real-time update
      websocket.broadcastNewPost(result.post);
    }

    return result;
  };

  const reportPost = async (postId: string, reason: string) => {
    const result = await ConfessionAPI.reportPost(postId, reason);
    if (result.success) {
      // Optionally remove from local state if auto-moderated
      loadPosts();
    }
    return result;
  };

  return {
    posts,
    loading,
    error,
    createPost,
    reportPost,
    refreshPosts: loadPosts
  };
}