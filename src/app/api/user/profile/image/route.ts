import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/server-auth';
import { uploadProfileImage } from '@/lib/dal/imageStorageDal';
import { User } from '@supabase/supabase-js';

// Maximum file size (5MB)
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Define response types
type SuccessResponse = { url: string };
type ErrorResponse = { error: string };
type DeleteResponse = { success: boolean };

export const POST = withAuth<SuccessResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    // Parse form data
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    
    // Validate file
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }
    
    // Check file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File must be an image' },
        { status: 400 }
      );
    }
    
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds the 5MB limit' },
        { status: 400 }
      );
    }
    
    // Upload the image
    const imageUrl = await uploadProfileImage(file);
    
    return NextResponse.json({ url: imageUrl });
  } catch (error: any) {
    console.error('Error uploading profile image:', error);
    
    return NextResponse.json(
      { error: error.message || 'Failed to upload image' },
      { status: 500 }
    );
  }
});

// Handle DELETE requests to remove profile images
export const DELETE = withAuth<DeleteResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const { searchParams } = new URL(req.url);
    const imageUrl = searchParams.get('url');
    
    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Image URL is required' },
        { status: 400 }
      );
    }
    
    // Import deleteImage function here to avoid circular dependencies
    const { deleteImage } = await import('@/lib/dal/imageStorageDal');
    
    await deleteImage(imageUrl, 'profile-pictures');
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting profile image:', error);
    
    return NextResponse.json(
      { error: error.message || 'Failed to delete image' },
      { status: 500 }
    );
  }
}); 