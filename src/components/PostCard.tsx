import { useState } from 'react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { EmojiReactions } from './EmojiReactions';
import { Post } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { MoreVertical, Flag, MessageCircle, Image as ImageIcon, ZoomIn } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PostCardProps {
  post: Post;
  onReport?: (postId: string, reason: string) => void;
  className?: string;
}

const CATEGORY_COLORS: Record<Post['category'], string> = {
  general: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
  academic: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  social: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  'mental-health': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  relationships: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200'
};

const CATEGORY_LABELS: Record<Post['category'], string> = {
  general: 'General',
  academic: 'Academic',
  social: 'Social',
  'mental-health': 'Mental Health',
  relationships: 'Relationships'
};

export function PostCard({ post, onReport, className }: PostCardProps) {
  const [showReactions, setShowReactions] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);

  const handleReport = () => {
    if (reportReason.trim() && onReport) {
      onReport(post.id, reportReason.trim());
      setReportReason('');
      setReportDialogOpen(false);
    }
  };

  const timeAgo = formatDistanceToNow(post.createdAt, { addSuffix: true });

  return (
    <Card className={cn("w-full transition-all hover:shadow-md", className)}>
      <CardContent className="pt-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2 flex-1">
            <Badge variant="secondary" className={CATEGORY_COLORS[post.category]}>
              {CATEGORY_LABELS[post.category]}
            </Badge>
            <span className="text-sm text-muted-foreground">•</span>
            <span className="text-sm text-muted-foreground">{timeAgo}</span>
            {post.image && (
              <>
                <span className="text-sm text-muted-foreground">•</span>
                <Badge variant="outline" className="text-xs">
                  <ImageIcon className="h-3 w-3 mr-1" />
                  Photo
                </Badge>
              </>
            )}
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
                <DialogTrigger asChild>
                  <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                    <Flag className="h-4 w-4 mr-2" />
                    Report Post
                  </DropdownMenuItem>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Report Post</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Help keep our community safe by reporting content that violates our guidelines.
                    </p>
                    <Textarea
                      placeholder="Please describe why you're reporting this post..."
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="min-h-[100px]"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setReportDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleReport}
                        disabled={!reportReason.trim()}
                      >
                        Submit Report
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Campus info */}
        <div className="flex items-center gap-1 mb-3">
          <span className="text-xs text-muted-foreground">📍</span>
          <span className="text-xs text-muted-foreground">{post.campusName}</span>
        </div>

        {/* Content */}
        {post.content && (
          <div className="mb-4">
            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
              {post.content}
            </p>
          </div>
        )}

        {/* Image */}
        {post.image && (
          <div className="mb-4">
            <div 
              className="relative rounded-lg overflow-hidden cursor-pointer group bg-muted"
              onClick={() => setImageDialogOpen(true)}
            >
              <img
                src={post.image.dataUrl}
                alt="Post attachment"
                className="w-full max-h-64 object-cover transition-transform group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                <ZoomIn className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
            
            {/* Image dialog for full view */}
            <Dialog open={imageDialogOpen} onOpenChange={setImageDialogOpen}>
              <DialogContent className="max-w-4xl max-h-[90vh] p-0">
                <div className="relative">
                  <img
                    src={post.image.dataUrl}
                    alt="Post attachment"
                    className="w-full h-auto max-h-[85vh] object-contain"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="absolute top-4 right-4"
                    onClick={() => setImageDialogOpen(false)}
                  >
                    Close
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {/* Compact reactions */}
        <EmojiReactions
          postId={post.id}
          reactions={post.reactions}
          compact
          className="mb-2"
        />
      </CardContent>

      <CardFooter className="pt-0">
        <div className="flex items-center justify-between w-full">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowReactions(!showReactions)}
            className="text-muted-foreground hover:text-foreground"
          >
            <MessageCircle className="h-4 w-4 mr-2" />
            React
          </Button>
          
          <div className="text-xs text-muted-foreground">
            {post.totalReactions} reaction{post.totalReactions !== 1 ? 's' : ''}
          </div>
        </div>
      </CardFooter>

      {/* Expanded reactions */}
      {showReactions && (
        <CardContent className="pt-0 border-t">
          <EmojiReactions
            postId={post.id}
            reactions={post.reactions}
            className="mt-4"
          />
        </CardContent>
      )}
    </Card>
  );
}