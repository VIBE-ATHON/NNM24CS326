import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PostCard } from '@/components/PostCard';
import { CreatePostModal } from '@/components/CreatePostModal';
import { CampusVerification } from '@/components/CampusVerification';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ChatList } from '@/components/ChatList';
import { ChatInterface } from '@/components/ChatInterface';
import { useSession } from '@/hooks/useSession';
import { usePosts } from '@/hooks/usePosts';
import { useChats } from '@/hooks/useChats';
import { useTheme } from '@/hooks/useTheme';
import { websocket } from '@/lib/websocket';
import { ConfessionAPI } from '@/lib/api';
import { Post, PostImage } from '@/lib/types';
import { AnonymousChat } from '@/lib/chatTypes';
import { 
  RefreshCw, 
  Wifi, 
  WifiOff, 
  Users, 
  MessageSquare, 
  Shield,
  Clock,
  TrendingUp,
  MessageCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Index() {
  const { session, loading: sessionLoading } = useSession();
  const { posts, loading: postsLoading, createPost, reportPost, refreshPosts } = usePosts(session?.campusId || undefined);
  const { chats, loading: chatsLoading, createChat, leaveChat, refreshChats } = useChats(session?.id, session?.campusId || undefined);
  const { effectiveTheme } = useTheme();
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [rateLimitStatus, setRateLimitStatus] = useState({ postsRemaining: 5, reactionsRemaining: 50, resetTime: new Date() });
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');
  const [activeTab, setActiveTab] = useState<'feed' | 'chats'>('feed');
  const [selectedChat, setSelectedChat] = useState<AnonymousChat | null>(null);

  useEffect(() => {
    // Initialize WebSocket connection
    websocket.connect().then(() => {
      setConnectionStatus('connected');
    });

    websocket.enableAutoReconnect();

    // Listen for connection events
    websocket.on('connection', () => setConnectionStatus('connected'));
    websocket.on('disconnection', () => setConnectionStatus('disconnected'));

    // Load rate limit status
    loadRateLimitStatus();

    return () => {
      websocket.disableAutoReconnect();
    };
  }, []);

  const loadRateLimitStatus = async () => {
    try {
      const status = await ConfessionAPI.getRateLimitStatus();
      setRateLimitStatus(status);
    } catch (error) {
      console.error('Failed to load rate limit status:', error);
    }
  };

  const handleCreatePost = async (content: string, category: Post['category'], image?: PostImage) => {
    const result = await createPost(content, category, image);
    if (result.success) {
      await loadRateLimitStatus();
    }
    return result;
  };

  const handleReportPost = async (postId: string, reason: string) => {
    await reportPost(postId, reason);
  };

  const handleRefresh = () => {
    refreshPosts();
    refreshChats();
    loadRateLimitStatus();
  };

  const handleCreateChat = async (initialMessage?: string) => {
    if (!session?.campusId) {
      return { success: false, error: 'Campus verification required' };
    }

    const result = await createChat({
      campusId: session.campusId,
      initialMessage
    });

    if (result.success && result.chat) {
      setActiveTab('chats');
      setSelectedChat(result.chat);
    }

    return result;
  };

  const handleChatSelect = (chat: AnonymousChat) => {
    setSelectedChat(chat);
  };

  const handleLeaveChat = async (chatId: string) => {
    const result = await leaveChat(chatId);
    if (result.success && selectedChat?.id === chatId) {
      setSelectedChat(null);
    }
    return result;
  };

  const sortedPosts = [...posts].sort((a, b) => {
    if (sortBy === 'popular') {
      return b.totalReactions - a.totalReactions;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const totalUnreadChats = chats.reduce((sum, chat) => sum + chat.unreadCount, 0);

  if (sessionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-muted-foreground">Initializing secure session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-6 w-6 text-blue-600" />
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Campus Confessions
                </h1>
              </div>
              
              {session?.isVerified && (
                <Badge variant="secondary" className="text-xs">
                  <Shield className="h-3 w-3 mr-1" />
                  {session.campusName}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Connection status */}
              <div className="flex items-center gap-1">
                {connectionStatus === 'connected' ? (
                  <Wifi className="h-4 w-4 text-green-500" />
                ) : (
                  <WifiOff className="h-4 w-4 text-red-500" />
                )}
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  {connectionStatus}
                </span>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
                disabled={postsLoading || chatsLoading}
              >
                <RefreshCw className={cn("h-4 w-4", (postsLoading || chatsLoading) && "animate-spin")} />
              </Button>

              <ThemeToggle />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Campus verification */}
        {!session?.isVerified && (
          <div className="mb-6">
            <CampusVerification onVerified={() => window.location.reload()} />
          </div>
        )}

        {session?.isVerified && (
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'feed' | 'chats')}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="feed" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Confession Feed
              </TabsTrigger>
              <TabsTrigger value="chats" className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4" />
                Anonymous Chats
                {totalUnreadChats > 0 && (
                  <Badge variant="destructive" className="text-xs ml-1">
                    {totalUnreadChats}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="feed" className="space-y-6">
              {/* Create post section */}
              <div className="space-y-4">
                <CreatePostModal
                  onCreatePost={handleCreatePost}
                  disabled={rateLimitStatus.postsRemaining <= 0}
                />
                
                {/* Rate limit info */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center gap-4">
                    <span>Posts remaining: {rateLimitStatus.postsRemaining}/5</span>
                    <span>Reactions remaining: {rateLimitStatus.reactionsRemaining}/50</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>Resets in {Math.ceil((rateLimitStatus.resetTime.getTime() - Date.now()) / (1000 * 60))}m</span>
                  </div>
                </div>

                {rateLimitStatus.postsRemaining <= 0 && (
                  <Alert>
                    <AlertDescription>
                      You've reached your posting limit. Try again after the reset time to maintain a healthy community pace.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              <Separator />

              {/* Feed controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {posts.length} confession{posts.length !== 1 ? 's' : ''} in your campus feed
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant={sortBy === 'newest' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setSortBy('newest')}
                  >
                    <Clock className="h-4 w-4 mr-1" />
                    Newest
                  </Button>
                  <Button
                    variant={sortBy === 'popular' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setSortBy('popular')}
                  >
                    <TrendingUp className="h-4 w-4 mr-1" />
                    Popular
                  </Button>
                </div>
              </div>

              {/* Posts feed */}
              <div className="space-y-4">
                {postsLoading && posts.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading confessions...</p>
                  </div>
                ) : sortedPosts.length === 0 ? (
                  <div className="text-center py-12 space-y-4">
                    <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto" />
                    <div>
                      <h3 className="font-medium text-lg mb-2">No confessions yet</h3>
                      <p className="text-muted-foreground mb-4">
                        Be the first to share something with your campus community
                      </p>
                      <CreatePostModal
                        onCreatePost={handleCreatePost}
                        disabled={rateLimitStatus.postsRemaining <= 0}
                        className="max-w-xs mx-auto"
                      />
                    </div>
                  </div>
                ) : (
                  <ScrollArea className="space-y-4">
                    {sortedPosts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        onReport={handleReportPost}
                        className="mb-4"
                      />
                    ))}
                  </ScrollArea>
                )}
              </div>
            </TabsContent>

            <TabsContent value="chats">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
                {/* Chat List */}
                <div className="lg:col-span-1">
                  <ChatList
                    chats={chats}
                    loading={chatsLoading}
                    onChatSelect={handleChatSelect}
                    onCreateChat={handleCreateChat}
                    selectedChatId={selectedChat?.id}
                    className="h-full"
                  />
                </div>

                {/* Chat Interface */}
                <div className="lg:col-span-2">
                  {selectedChat && session ? (
                    <ChatInterface
                      chat={selectedChat}
                      sessionId={session.id}
                      onLeaveChat={handleLeaveChat}
                      className="h-full"
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center border rounded-lg bg-card">
                      <div className="text-center space-y-3">
                        <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto" />
                        <div>
                          <h3 className="font-medium text-lg mb-2">Select a chat to start messaging</h3>
                          <p className="text-muted-foreground mb-4">
                            Choose an existing conversation or start a new anonymous chat
                          </p>
                          <Button onClick={() => handleCreateChat()}>
                            Start New Chat
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}

        {/* Privacy footer */}
        {session?.isVerified && (
          <div className="text-center py-6 border-t mt-8">
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground mb-2">
              <Shield className="h-3 w-3" />
              <span>Your privacy is protected</span>
            </div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              All posts and chats are anonymous and automatically expire. 
              No personal information is collected or stored. Image metadata is automatically removed.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}