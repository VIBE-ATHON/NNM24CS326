import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { stripImageMetadata, validateImageFile, formatFileSize, ImageProcessingResult } from '@/lib/imageUtils';
import { PostImage } from '@/lib/types';
import { Upload, X, Image as ImageIcon, AlertCircle, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImageUploadProps {
  onImageSelect: (image: PostImage | null) => void;
  disabled?: boolean;
  className?: string;
}

export function ImageUpload({ onImageSelect, disabled, className }: ImageUploadProps) {
  const [selectedImage, setSelectedImage] = useState<PostImage | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string>('');
  const [processingProgress, setProcessingProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File) => {
    setError('');
    setProcessing(true);
    setProcessingProgress(0);

    // Validate file
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid file');
      setProcessing(false);
      return;
    }

    try {
      // Simulate processing progress
      const progressInterval = setInterval(() => {
        setProcessingProgress(prev => Math.min(prev + 10, 90));
      }, 100);

      // Process image (strip metadata and compress)
      const result: ImageProcessingResult = await stripImageMetadata(file);
      
      clearInterval(progressInterval);
      setProcessingProgress(100);

      if (result.success && result.dataUrl) {
        const image: PostImage = {
          id: `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          dataUrl: result.dataUrl,
          originalSize: result.originalSize || 0,
          compressedSize: result.compressedSize || 0,
          uploadedAt: new Date()
        };

        setSelectedImage(image);
        onImageSelect(image);
      } else {
        setError(result.error || 'Failed to process image');
        onImageSelect(null);
      }
    } catch (error) {
      setError('Failed to process image. Please try again.');
      onImageSelect(null);
    } finally {
      setProcessing(false);
      setTimeout(() => setProcessingProgress(0), 1000);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled || processing) return;

    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find(file => file.type.startsWith('image/'));
    
    if (imageFile) {
      handleFileSelect(imageFile);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    onImageSelect(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const triggerFileSelect = () => {
    if (disabled || processing) return;
    fileInputRef.current?.click();
  };

  return (
    <div className={cn("space-y-3", className)}>
      {!selectedImage ? (
        <div
          className={cn(
            "border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center transition-colors",
            "hover:border-muted-foreground/50 hover:bg-muted/25",
            disabled && "opacity-50 cursor-not-allowed",
            processing && "border-blue-500 bg-blue-50 dark:bg-blue-950"
          )}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onDragEnter={(e) => e.preventDefault()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileInputChange}
            className="hidden"
            disabled={disabled || processing}
          />

          {processing ? (
            <div className="space-y-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto" />
              <p className="text-sm text-muted-foreground">Processing image...</p>
              <Progress value={processingProgress} className="w-full max-w-xs mx-auto" />
              <p className="text-xs text-muted-foreground">
                Removing metadata and compressing...
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <ImageIcon className="h-10 w-10 text-muted-foreground mx-auto" />
              <div>
                <p className="text-sm font-medium">Add a photo to your confession</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Drag and drop or click to select
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={triggerFileSelect}
                disabled={disabled || processing}
              >
                <Upload className="h-4 w-4 mr-2" />
                Choose Image
              </Button>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>• JPEG, PNG, WebP up to 5MB</p>
                <p>• Metadata automatically removed for privacy</p>
                <p>• Images are compressed and resized</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative rounded-lg overflow-hidden border bg-muted">
            <img
              src={selectedImage.dataUrl}
              alt="Selected image"
              className="w-full h-48 object-cover"
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="absolute top-2 right-2"
              onClick={removeImage}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Check className="h-3 w-3 text-green-500" />
            <span>Image processed successfully</span>
            <span>•</span>
            <span>
              {formatFileSize(selectedImage.originalSize)} → {formatFileSize(selectedImage.compressedSize)}
            </span>
          </div>
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}