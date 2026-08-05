'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, Loader2, X, Info } from 'lucide-react';
import Image from 'next/image';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ImageUploaderProps {
  onUploadComplete: (url: string) => void;
  endpoint: string;
  currentImageUrl?: string;
  onDelete?: () => void;
  className?: string;
  disabled?: boolean;
}

export default function ImageUploader({
  onUploadComplete,
  endpoint,
  currentImageUrl,
  onDelete,
  className = '',
  disabled = false
}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDataUrl, setIsDataUrl] = useState<boolean>(false);

  // Check if current image is a data URL
  useState(() => {
    if (currentImageUrl?.startsWith('data:')) {
      setIsDataUrl(true);
    }
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset error state
    setError(null);
    
    // Create a preview
    setPreviewUrl(URL.createObjectURL(file));
    
    // Start upload
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      const data = await res.json();
      
      // Check if we got back a data URL instead of a storage URL
      if (data.url?.startsWith('data:')) {
        setIsDataUrl(true);
      } else {
        setIsDataUrl(false);
      }
      
      onUploadComplete(data.url);
    } catch (err: any) {
      setError(err.message || 'Failed to upload image');
      setPreviewUrl(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!currentImageUrl || !onDelete) return;
    
    try {
      // Call API to delete the image
      await fetch(`${endpoint}?url=${encodeURIComponent(currentImageUrl)}`, {
        method: 'DELETE'
      });
      
      // Call the onDelete callback
      onDelete();
      
      // Clear preview and data URL status
      setPreviewUrl(null);
      setIsDataUrl(false);
    } catch (err: any) {
      setError(err.message || 'Failed to delete image');
    }
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {/* Display current image or preview */}
      {(currentImageUrl || previewUrl) && (
        <div className="relative w-24 h-24 mb-2">
          <Image
            src={previewUrl || currentImageUrl || ''}
            alt="Image preview"
            fill
            className="object-cover rounded-md"
          />
          {isDataUrl && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="absolute top-0 left-0 bg-yellow-500 text-white rounded-tl-md p-1">
                    <Info size={12} />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Using fallback storage. Create storage buckets in Supabase for optimal use.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <button
            type="button"
            onClick={handleDelete}
            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
            aria-label="Remove image"
            disabled={disabled || isUploading}
          >
            <X size={14} />
          </button>
        </div>
      )}
      
      <label className={`cursor-pointer ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}>
        <div className="flex items-center gap-2 p-2 border border-dashed rounded-md hover:bg-gray-50 transition-colors">
          {isUploading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Upload size={16} />
              <span>Upload image</span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
            disabled={isUploading || disabled}
          />
        </div>
      </label>
      
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
} 