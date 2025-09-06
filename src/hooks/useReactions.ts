import { useState, useEffect, useCallback } from 'react';
import { EmojiReaction } from '@/lib/types';
import { ConfessionAPI } from '@/lib/api';
import { websocket } from '@/lib/websocket';

export function useReactions(postId: string) {
  const [userReactions, setUserReactions] = useState<EmojiReaction['emojiType'][]>([]);
  const [loading, setLoading] = useState(false);

  const loadUserReactions = useCallback(async () => {
    try {
      const reactions = await ConfessionAPI.getUserReactions(postId);
      setUserReactions(reactions);
    } catch (error) {
      console.error('Failed to load user reactions:', error);
    }
  }, [postId]);

  useEffect(() => {
    loadUserReactions();
  }, [loadUserReactions]);

  const addReaction = async (emojiType: EmojiReaction['emojiType']) => {
    if (userReactions.includes(emojiType)) {
      return { success: false, error: 'Already reacted with this emoji' };
    }

    setLoading(true);
    try {
      const result = await ConfessionAPI.addReaction({
        postId,
        emojiType
      });

      if (result.success) {
        setUserReactions(prev => [...prev, emojiType]);
        // Simulate broadcasting the reaction update
        // In a real app, the server would broadcast this
        setTimeout(() => {
          websocket.broadcastReactionUpdate(postId, emojiType, 0); // Count will be updated by the posts hook
        }, 100);
      }

      return result;
    } catch (error) {
      console.error('Failed to add reaction:', error);
      return { success: false, error: 'Failed to add reaction' };
    } finally {
      setLoading(false);
    }
  };

  const removeReaction = async (emojiType: EmojiReaction['emojiType']) => {
    if (!userReactions.includes(emojiType)) {
      return { success: false, error: 'Reaction not found' };
    }

    setLoading(true);
    try {
      const result = await ConfessionAPI.removeReaction(postId, emojiType);

      if (result.success) {
        setUserReactions(prev => prev.filter(type => type !== emojiType));
        // Simulate broadcasting the reaction update
        setTimeout(() => {
          websocket.broadcastReactionUpdate(postId, emojiType, 0); // Count will be updated by the posts hook
        }, 100);
      }

      return result;
    } catch (error) {
      console.error('Failed to remove reaction:', error);
      return { success: false, error: 'Failed to remove reaction' };
    } finally {
      setLoading(false);
    }
  };

  const toggleReaction = async (emojiType: EmojiReaction['emojiType']) => {
    if (userReactions.includes(emojiType)) {
      return await removeReaction(emojiType);
    } else {
      return await addReaction(emojiType);
    }
  };

  return {
    userReactions,
    loading,
    addReaction,
    removeReaction,
    toggleReaction,
    hasReacted: (emojiType: EmojiReaction['emojiType']) => userReactions.includes(emojiType)
  };
}