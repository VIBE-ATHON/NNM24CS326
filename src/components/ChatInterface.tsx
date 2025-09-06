import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ImageUpload } from './ImageUpload';
import { AnonymousChat, ChatMessage } from '@/lib/chatTypes';
import { PostImage } from '@/lib/types';
import { formatChatTime, generateAnonymousIdentity } from '@/lib/chatUtils';
import { useChatMessages } from '@/hooks/useChats';
import { 
  Send, 
  Image as ImageIcon, 
  MoreVertical, 
  LogOut, 
  Clock,
  Users,
  Shield,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatInterfaceProps {
  chat: AnonymousChat;
  sessionId: string;
  onLeaveChat: (chatId: string) => Promise<{ success: boolean; error?: string }>;
  className?: string;
}

export function ChatInterface({ chat, sessionId, onLeaveChat, className }: ChatInterfaceProps) {
  const { messages, loading, sendMessage } = useChatMessages(chat.id, sessionId);
  const [messageText, setMessageText] = useState('');
  const [selectedImage, setSelectedImage] = useState<PostImage | null>(null);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const userIdentity = generateAnonymousIdentity(sessionId);

  useEffect(() => {
    // Scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Focus input when chat loads
    inputRef.current?.focus();
  }, [chat.id]);

  const handleSendMessage = async () => {
    if ((!messageText.trim() && !selectedImage) || sending) return;

    setSending(true);
    try {
      const result = await sendMessage({
        chatId: chat.id,
        content: messageText.trim() || undefined,
        image: selectedImage ? {
          id: selectedImage.id,
          dataUrl: selectedImage.dataUrl,
          originalSize: selectedImage.originalSize,
          compressedSize: selectedImage.compressedSize
        } : undefined
      });

      if (result.success) {
        setMessageText('');
        setSelectedImage(null);
        setShowImageUpload(false);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleLeaveChat = async () => {
    await onLeaveChat(chat.id);
  };

  const otherParticipants = chat.participantNames.filter((_, index) => 
    chat.participantIds[index] !== sessionId
  );

  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Chat Header */}
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white text-sm font-medium">
                {otherParticipants.length > 0 ? otherParticipants[0].split(' ')[1]?.[0] || '?' : '?'}
              </div>
              <div>
                <h3 className="font-medium text-sm">
                  {otherParticipants.length > 0 ? otherParticipants.join(', ') : 'Waiting for match...'}
                </h3>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Users className="h-3 w-3" />
                  <span>{chat.participantIds.length} participant{chat.participantIds.length !== 1 ? 's' : ''}</span>
                  <span>•</span>
                  <Clock className="h-3 w-3" />
                  <span>Expires {formatChatTime(chat.expiresAt)}</span>
                </div>
              </div>
            </div>
            
            <Badge variant="secondary" className="text-xs">
              <Shield className="h-3 w-3 mr-1" />
              Anonymous
            </Badge>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleLeaveChat} className="text-red-600">
                <LogOut className="h-4 w-4 mr-2" />
                Leave Chat
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white text-xl mx-auto">
              💬
            </div>
            <div>
              <h3 className="font-medium mb-1">Start the conversation</h3>
              <p className="text-sm text-muted-foreground">
                Send a message to break the ice with your anonymous chat partner
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isOwn={message.senderId === sessionId}
                senderName={message.senderId === sessionId ? userIdentity.name : 
                  otherParticipants.find((_, index) => chat.participantIds[index] === message.senderId) || 'Anonymous'
                }
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </ScrollArea>

      {/* Image Upload Area */}
      {showImageUpload && (
        <div className="p-4 border-t bg-muted/25">
          <div className="flex items-start justify-between mb-2">
            <span className="text-sm font-medium">Add Photo</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowImageUpload(false);
                setSelectedImage(null);
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <ImageUpload
            onImageSelect={setSelectedImage}
            disabled={sending}
          />
        </div>
      )}

      {/* Message Input */}
      <div className="p-4 border-t">
        <div className="flex items-end gap-2">
          <div className="flex-1 space-y-2">
            {selectedImage && (
              <div className="relative inline-block">
                <img
                  src={selectedImage.dataUrl}
                  alt="Selected"
                  className="w-16 h-16 object-cover rounded border"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute -top-2 -right-2 h-6 w-6 p-0"
                  onClick={() => setSelectedImage(null)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Input
                ref={inputRef}
                placeholder="Type your message..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={sending}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowImageUpload(!showImageUpload)}
                disabled={sending}
              >
                <ImageIcon className="h-4 w-4" />
              </Button>
              <Button
                onClick={handleSendMessage}
                disabled={(!messageText.trim() && !selectedImage) || sending}
                size="sm"
              >
                {sending ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  senderName: string;
}

function MessageBubble({ message, isOwn, senderName }: MessageBubbleProps) {
  if (message.messageType === 'system') {
    return (
      <div className="text-center">
        <div className="inline-block px-3 py-1 bg-muted rounded-full text-xs text-muted-foreground">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex", isOwn ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[70%] space-y-1")}>
        {!isOwn && (
          <div className="text-xs text-muted-foreground px-3">
            {senderName}
          </div>
        )}
        <div
          className={cn(
            "rounded-lg px-3 py-2 text-sm",
            isOwn
              ? "bg-blue-600 text-white"
              : "bg-muted"
          )}
        >
          {message.image && (
            <div className="mb-2">
              <img
                src={message.image.dataUrl}
                alt="Shared image"
                className="max-w-full h-auto rounded border"
              />
            </div>
          )}
          {message.content && (
            <p className="whitespace-pre-wrap break-words">
              {message.content}
            </p>
          )}
        </div>
        <div className={cn("text-xs text-muted-foreground px-3", isOwn && "text-right")}>
          {formatChatTime(message.timestamp)}
        </div>
      </div>
    </div>
  );
}