import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ImageUpload } from './ImageUpload';
import { Post, PostImage } from '@/lib/types';
import { PenTool, AlertCircle, Lock, Shield, Clock, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CreatePostModalProps {
  onCreatePost: (content: string, category: Post['category'], image?: PostImage) => Promise<{ success: boolean; error?: string }>;
  disabled?: boolean;
  className?: string;
}

const CATEGORY_OPTIONS: { value: Post['category']; label: string; description: string }[] = [
  { value: 'general', label: 'General', description: 'Everyday thoughts and experiences' },
  { value: 'academic', label: 'Academic', description: 'Studies, exams, and school stress' },
  { value: 'social', label: 'Social', description: 'Friendships, social situations' },
  { value: 'mental-health', label: 'Mental Health', description: 'Emotional support and wellness' },
  { value: 'relationships', label: 'Relationships', description: 'Dating, love, and connections' }
];

export function CreatePostModal({ onCreatePost, disabled, className }: CreatePostModalProps) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<Post['category']>('general');
  const [selectedImage, setSelectedImage] = useState<PostImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const characterCount = content.length;
  const maxCharacters = 500;
  const minCharacters = 10;
  const remainingCharacters = maxCharacters - characterCount;

  const handleSubmit = async () => {
    if (content.trim().length < minCharacters && !selectedImage) {
      setError(`Post must be at least ${minCharacters} characters long or include an image`);
      return;
    }

    if (content.trim().length > maxCharacters) {
      setError(`Post exceeds ${maxCharacters} character limit`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await onCreatePost(content.trim(), category, selectedImage || undefined);
      
      if (result.success) {
        setContent('');
        setCategory('general');
        setSelectedImage(null);
        setOpen(false);
      } else {
        setError(result.error || 'Failed to create post');
      }
    } catch (error) {
      setError('Failed to create post. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setContent('');
      setCategory('general');
      setSelectedImage(null);
      setError('');
    }
    setOpen(newOpen);
  };

  const hasContent = content.trim().length >= minCharacters || selectedImage;
  const isValid = hasContent && content.trim().length <= maxCharacters;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button 
          disabled={disabled}
          className={cn("w-full justify-start text-left h-12", className)}
          variant="outline"
        >
          <PenTool className="h-4 w-4 mr-2" />
          Share something anonymously...
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenTool className="h-5 w-5" />
            New Anonymous Post
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Privacy notice */}
          <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <Shield className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-blue-700 dark:text-blue-300">
              <p className="font-medium mb-1">Your privacy is protected</p>
              <p>Posts are completely anonymous and automatically expire after 30 days. Image metadata is automatically removed.</p>
            </div>
          </div>

          {/* Category selection */}
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={(value) => setCategory(value as Post['category'])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div>
                      <div className="font-medium">{option.label}</div>
                      <div className="text-xs text-muted-foreground">{option.description}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Content input */}
          <div className="space-y-2">
            <Label htmlFor="content">Your confession</Label>
            <Textarea
              id="content"
              placeholder="Share your thoughts, feelings, or experiences anonymously..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[120px] resize-none"
              disabled={loading}
            />
            
            {/* Character count */}
            <div className="flex justify-between items-center text-xs">
              <span className={cn(
                "text-muted-foreground",
                !selectedImage && characterCount < minCharacters && "text-orange-500",
                remainingCharacters < 50 && "text-orange-500",
                remainingCharacters < 0 && "text-red-500"
              )}>
                {!selectedImage && characterCount < minCharacters 
                  ? `${minCharacters - characterCount} more characters needed`
                  : `${remainingCharacters} characters remaining`
                }
              </span>
              
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  <Lock className="h-3 w-3 mr-1" />
                  Anonymous
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  <Clock className="h-3 w-3 mr-1" />
                  30 days
                </Badge>
              </div>
            </div>
          </div>

          <Separator />

          {/* Image upload */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4" />
              Add Photo (Optional)
            </Label>
            <ImageUpload
              onImageSelect={setSelectedImage}
              disabled={loading}
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading || !isValid}
            >
              {loading ? 'Posting...' : 'Post Anonymously'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}