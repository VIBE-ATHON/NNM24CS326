import { Button } from '@/components/ui/button';
import { useReactions } from '@/hooks/useReactions';
import { EmojiReaction } from '@/lib/types';
import { cn } from '@/lib/utils';

const EMOJI_CONFIG: Record<EmojiReaction['emojiType'], { emoji: string; label: string; color: string }> = {
  support: { emoji: '❤️', label: 'Support', color: 'text-red-500' },
  empathy: { emoji: '😢', label: 'Empathy', color: 'text-blue-500' },
  humor: { emoji: '😂', label: 'Humor', color: 'text-yellow-500' },
  applause: { emoji: '👏', label: 'Applause', color: 'text-green-500' },
  thoughtful: { emoji: '🤔', label: 'Thoughtful', color: 'text-purple-500' },
  surprised: { emoji: '😮', label: 'Surprised', color: 'text-orange-500' }
};

interface EmojiReactionsProps {
  postId: string;
  reactions: Record<EmojiReaction['emojiType'], number>;
  compact?: boolean;
  className?: string;
}

export function EmojiReactions({ postId, reactions, compact = false, className }: EmojiReactionsProps) {
  const { userReactions, loading, toggleReaction, hasReacted } = useReactions(postId);

  const handleReactionClick = async (emojiType: EmojiReaction['emojiType']) => {
    if (loading) return;
    
    const result = await toggleReaction(emojiType);
    if (!result.success && result.error) {
      // Could show a toast notification here
      console.error('Reaction failed:', result.error);
    }
  };

  if (compact) {
    return (
      <div className={cn("flex items-center gap-2 flex-wrap", className)}>
        {Object.entries(reactions).map(([type, count]) => {
          if (count === 0) return null;
          
          const config = EMOJI_CONFIG[type as EmojiReaction['emojiType']];
          const isActive = hasReacted(type as EmojiReaction['emojiType']);
          
          return (
            <Button
              key={type}
              variant="ghost"
              size="sm"
              className={cn(
                "h-7 px-2 text-xs gap-1 hover:bg-gray-100 dark:hover:bg-gray-800",
                isActive && "bg-gray-100 dark:bg-gray-800 ring-1 ring-gray-200 dark:ring-gray-700"
              )}
              onClick={() => handleReactionClick(type as EmojiReaction['emojiType'])}
              disabled={loading}
            >
              <span className="text-sm">{config.emoji}</span>
              <span className={cn("font-medium", isActive && config.color)}>
                {count}
              </span>
            </Button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn("grid grid-cols-3 gap-2", className)}>
      {Object.entries(EMOJI_CONFIG).map(([type, config]) => {
        const count = reactions[type as EmojiReaction['emojiType']];
        const isActive = hasReacted(type as EmojiReaction['emojiType']);
        
        return (
          <Button
            key={type}
            variant="outline"
            size="sm"
            className={cn(
              "flex flex-col items-center gap-1 h-16 hover:bg-gray-50 dark:hover:bg-gray-900 transition-all",
              isActive && "bg-gray-50 dark:bg-gray-900 ring-2 ring-offset-2",
              isActive && config.color.replace('text-', 'ring-')
            )}
            onClick={() => handleReactionClick(type as EmojiReaction['emojiType'])}
            disabled={loading}
          >
            <span className="text-lg">{config.emoji}</span>
            <div className="flex flex-col items-center">
              <span className={cn(
                "text-xs font-medium",
                isActive && config.color
              )}>
                {count}
              </span>
              <span className="text-xs text-muted-foreground">
                {config.label}
              </span>
            </div>
          </Button>
        );
      })}
    </div>
  );
}