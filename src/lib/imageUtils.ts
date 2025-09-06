// Image processing utilities for anonymous photo uploads

export interface ImageProcessingResult {
  success: boolean;
  dataUrl?: string;
  error?: string;
  originalSize?: number;
  compressedSize?: number;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_WIDTH = 800;
const MAX_HEIGHT = 600;
const QUALITY = 0.8;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Strip EXIF data and metadata by redrawing the image on canvas
export function stripImageMetadata(file: File): Promise<ImageProcessingResult> {
  return new Promise((resolve) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      resolve({
        success: false,
        error: 'Unsupported file type. Please use JPEG, PNG, or WebP.'
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      resolve({
        success: false,
        error: 'File too large. Maximum size is 5MB.'
      });
      return;
    }

    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      resolve({
        success: false,
        error: 'Canvas not supported'
      });
      return;
    }

    img.onload = () => {
      // Calculate new dimensions while maintaining aspect ratio
      let { width, height } = img;
      
      if (width > MAX_WIDTH || height > MAX_HEIGHT) {
        const aspectRatio = width / height;
        
        if (width > height) {
          width = MAX_WIDTH;
          height = width / aspectRatio;
        } else {
          height = MAX_HEIGHT;
          width = height * aspectRatio;
        }
      }

      // Set canvas dimensions
      canvas.width = width;
      canvas.height = height;

      // Draw image (this strips all metadata)
      ctx.drawImage(img, 0, 0, width, height);

      // Convert to data URL with compression
      const dataUrl = canvas.toDataURL('image/jpeg', QUALITY);
      
      // Calculate compressed size (approximate)
      const compressedSize = Math.round((dataUrl.length * 3) / 4);

      resolve({
        success: true,
        dataUrl,
        originalSize: file.size,
        compressedSize
      });
    };

    img.onerror = () => {
      resolve({
        success: false,
        error: 'Failed to load image'
      });
    };

    // Create object URL and load image
    const objectUrl = URL.createObjectURL(file);
    img.src = objectUrl;

    // Clean up object URL after loading
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      img.onload(); // Call the original onload
    };
  });
}

// Validate image file before processing
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Unsupported file type. Please use JPEG, PNG, or WebP.'
    };
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: 'File too large. Maximum size is 5MB.'
    };
  }

  return { valid: true };
}

// Generate a unique filename for storage
export function generateImageId(): string {
  return `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Format file size for display
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}