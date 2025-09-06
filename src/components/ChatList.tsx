import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AnonymousChat } from '@/lib/chatTypes';
import { formatChatTime, truncateMessage } from '@/lib/chatUtils';
import { 
  MessageCircle, 
  Plus, 
  Users, 
  Clock, 
  AlertCircle,
  Send,
  Shield
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatListProps {
  chats: AnonymousChat[];
  loading: boolean;
  onChatSelect: (chat: AnonymousChat) => void;
  onCreateChat: (initialMessage?: string) => Promise<{ success: boolean; error?: string }>;
  selectedChatId?: string;
  className?: string;
}

export function ChatList({ 
  chats, 
  loading, 
  onChatSelect, 
  onCreateChat, 
  selectedChatId,
  className 
}: ChatListProps) {
  const [createChatOpen, setCreateChatOpen] = useState(false);
  const [initialMessage, setInitialMessage] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const handleCreateChat = async () => {
    setCreating(true);
    setError('');

    try {
      const result = await onCreateChat(initialMessage.trim() || undefined);
      if (result.success) {
        setInitialMessage('');
        setCreateChatOpen(false);
      } else {
        setError(result.error || 'Failed to create chat');
      }
    } catch (error) {
      setError('Failed to create chat');
    } finally {
      setCreating(false);
    }
  };

  const activeChats = chats.filter(chat => chat.isActive && new Date() < chat.expiresAt);
  const totalUnread = activeChats.reduce((sum, chat) => sum + chat.unreadCount, 0);

  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-blue-600" />
            <h2 className="font-semibold">Anonymous Chats</h2>
            {totalUnread > 0 && (
              <Badge variant="destructive" className="text-xs">
                {totalUnread}
              </Badge>
            )}
          </div>

          <Dialog open={createChatOpen} onOpenChange={setCreateChatOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                New Chat
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5" />
                  Start Anonymous Chat
                </DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <Shield className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-blue-700 dark:text-blue-300">
                    <p className="font-medium mb-1">Anonymous & Private</p>
                    <p>You'll be matched with another student from your campus. Chats expire after 48 hours.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Optional: Start with a message
                  </label>
                  <Textarea
                    placeholder="Hi! I'm looking for someone to chat with about..."
                    value={initialMessage}
                    onChange={(e) => setInitialMessage(e.target.value)}
                    className="min-h-[80px]"
                    disabled={creating}
                  />
                  <p className="text-xs text-muted-foreground">
                    This helps match you with someone who might want to talk about similar topics.
                  </p>
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setCreateChatOpen(false)}
                    disabled={creating}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreateChat}
                    disabled={creating}
                  >
                    {creating ? 'Finding Match...' : 'Start Chat'}
                    <Send className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="text-xs text-muted-foreground">
          {activeChats.length} active chat{activeChats.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Chat List */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="p-4 text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading chats...</p>
          </div>
        ) : activeChats.length === 0 ? (
          <div className="p-6 text-center space-y-3">
            <MessageCircle className="h-8 w-8 text-muted-foreground mx-auto" />
            <div>
              <h3 className="font-medium mb-1">No active chats</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Start an anonymous conversation with a fellow student
              </p>
              <Button
                size="sm"
                onClick={() => setCreateChatOpen(true)}
              >
                <Plus className="h-4 w-4 mr-1" />
                Start First Chat
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {activeChats.map((chat) => (
              <Card
                key={chat.id}
                className={cn(
                  "cursor-pointer transition-all hover:shadow-sm",
                  selectedChatId === chat.id && "ring-2 ring-blue-500"
                )}
                onClick={() => onChatSelect(chat)}
              >
                <CardContent className="p-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        {chat.participantNames.slice(0, 2).map((name, index) => (
                          <span key={index} className="text-sm font-medium">
                            {name.split(' ')[1]} {/* Show just the animal name */}
                            {index < chat.participantNames.length - 1 && ', '}
                          </span>
                        ))}
                      </div>
                      {chat.participantIds.length > 1 && (
                        <Badge variant="secondary" className="text-xs">
                          <Users className="h-3 w-3 mr-1" />
                          {chat.participantIds.length}
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {chat.unreadCount > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {chat.unreadCount}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {formatChatTime(chat.lastActivity)}
                      </span>
                    </div>
                  </div>

                  {chat.lastMessage && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">
                        {chat.lastMessage.messageType === 'system' ? (
                          <span className="italic">{truncateMessage(chat.lastMessage.content)}</span>
                        ) : chat.lastMessage.messageType === 'image' ? (
                          <span className="flex items-center gap-1">
                            📷 Photo message
                          </span>
                        ) : (
                          truncateMessage(chat.lastMessage.content)
                        )}
                      </p>
                    </div>
                  )}

                  {/* Expiration indicator */}
                  <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>
                      Expires {formatChatTime(chat.expiresAt)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}