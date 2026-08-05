import { getSupabaseClient, getAuthenticatedUser } from './index';

/**
 * Generates a unique filename for an uploaded file
 */
function generateUniqueFileName(userId: string, originalName: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10);
  const fileExt = originalName.split('.').pop() || 'jpg';
  
  return `${userId}-${timestamp}-${random}.${fileExt}`;
}

/**
 * Check if a bucket exists in Supabase
 */
async function checkBucketExists(bucketName: string): Promise<boolean> {
  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase.storage.getBucket(bucketName);
    
    if (error) {
      // If error code is 404, bucket doesn't exist
      if (error.message.includes('not found') || error.message.includes('Bucket not found')) {
        return false;
      }
      
      // Some other error occurred
      console.error(`Error checking bucket ${bucketName}:`, error);
      return false;
    }
    
    return !!data;
  } catch (error) {
    console.error(`Error checking bucket ${bucketName}:`, error);
    return false;
  }
}

/**
 * Upload a profile image for a user
 * @param file The file object from a form upload
 * @returns The public URL of the uploaded image
 */
export async function uploadProfileImage(file: File): Promise<string> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    // Check if bucket exists
    const bucketExists = await checkBucketExists('profile-pictures');
    
    if (!bucketExists) {
      // Don't try to create bucket anymore, just use fallback
      console.warn('Storage bucket not found, falling back to data URL storage');
      return await storeImageAsDataUrl(file);
    }
    
    // Generate a unique filename
    const fileName = generateUniqueFileName(user.id, file.name);
    const filePath = `${user.id}/${fileName}`;
    
    // Upload file to profile-pictures bucket
    const { error } = await supabase.storage
      .from('profile-pictures')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });
      
    if (error) {
      // If bucket doesn't exist or permission issues, fall back to data URL
      if (error.message.includes('not found') || error.message.includes('Bucket not found')) {
        console.warn('Storage bucket not found, falling back to data URL storage');
        return await storeImageAsDataUrl(file);
      }
      
      throw error;
    }
    
    // Get public URL for the uploaded file
    const { data: { publicUrl } } = supabase.storage
      .from('profile-pictures')
      .getPublicUrl(filePath);
      
    // Update user metadata with the new avatar URL
    await updateUserAvatarUrl(publicUrl);
    
    return publicUrl;
  } catch (error) {
    console.error('Error uploading profile image:', error);
    // Try fallback if possible
    try {
      return await storeImageAsDataUrl(file);
    } catch (fallbackError) {
      console.error('Fallback also failed:', fallbackError);
      throw new Error('Failed to upload profile image: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }
}

/**
 * Convert a File to a base64 data URL (server-side compatible)
 */
async function storeImageAsDataUrl(file: File): Promise<string> {
  try {
    // Check file size (200KB max for this method)
    if (file.size > 200 * 1024) {
      throw new Error('Image too large for fallback method (max 200KB)');
    }
    
    // Convert file to base64 data URL
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const dataUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
    
    // Store in user metadata
    const supabase = await getSupabaseClient();
    
    const { error } = await supabase.auth.updateUser({
      data: { 
        avatar_url: dataUrl,
        avatar_is_data_url: true
      }
    });
    
    if (error) {
      throw error;
    }
    
    return dataUrl;
  } catch (error) {
    console.error('Error storing image as data URL:', error);
    throw error;
  }
}

/**
 * Upload an image for quiz or test materials
 * @param file The file object from a form upload
 * @param type The type of material ('quiz' or 'test')
 * @param itemId The ID of the quiz or test
 * @returns The public URL of the uploaded image
 */
export async function uploadMaterialImage(
  file: File,
  type: 'quiz' | 'test',
  itemId: string
): Promise<string> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    // Check if bucket exists
    const bucketExists = await checkBucketExists('material-images');
    
    if (!bucketExists) {
      throw new Error('Storage bucket "material-images" does not exist. Please contact your administrator to set up the required storage buckets.');
    }
    
    // Generate a unique filename
    const fileName = generateUniqueFileName(user.id, file.name);
    const filePath = `${user.id}/${type}/${itemId}/${fileName}`;
    
    // Upload file to materials bucket
    const { error } = await supabase.storage
      .from('material-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });
      
    if (error) {
      throw error;
    }
    
    // Get public URL for the uploaded file
    const { data: { publicUrl } } = supabase.storage
      .from('material-images')
      .getPublicUrl(filePath);
      
    return publicUrl;
  } catch (error) {
    console.error(`Error uploading ${type} material image:`, error);
    throw new Error(`Failed to upload ${type} material image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Update user's avatar URL in their metadata
 */
async function updateUserAvatarUrl(url: string): Promise<void> {
  try {
    const supabase = await getSupabaseClient();
    
    // Update user metadata with the new avatar URL
    const { error } = await supabase.auth.updateUser({
      data: { 
        avatar_url: url,
        avatar_is_data_url: false
      }
    });
    
    if (error) {
      throw error;
    }
  } catch (error) {
    console.error('Error updating user avatar URL:', error);
    throw new Error('Failed to update user avatar');
  }
}

/**
 * Delete an uploaded image
 * @param url The URL of the image to delete
 * @param bucket The storage bucket name
 */
export async function deleteImage(url: string, bucket: 'profile-pictures' | 'material-images'): Promise<void> {
  try {
    // Skip deletion for data URLs
    if (url.startsWith('data:')) {
      await clearDataUrlImage();
      return;
    }
    
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    // Check if bucket exists
    const bucketExists = await checkBucketExists(bucket);
    
    if (!bucketExists) {
      throw new Error(`Storage bucket "${bucket}" does not exist`);
    }
    
    // Extract the path from the URL
    const urlObj = new URL(url);
    const path = urlObj.pathname.split('/').slice(-2).join('/');
    
    // Only allow deletion if path starts with user ID (for security)
    if (!path.startsWith(user.id) && bucket === 'profile-pictures') {
      throw new Error('Unauthorized to delete this image');
    }
    
    // Delete the file
    const { error } = await supabase.storage
      .from(bucket)
      .remove([path]);
      
    if (error) {
      throw error;
    }
    
    // If profile image was deleted, clear the avatar_url in user metadata
    if (bucket === 'profile-pictures') {
      await clearUserAvatarUrl();
    }
  } catch (error) {
    console.error('Error deleting image:', error);
    throw new Error('Failed to delete image');
  }
}

/**
 * Clear data URL image from user metadata
 */
async function clearDataUrlImage(): Promise<void> {
  try {
    const supabase = await getSupabaseClient();
    
    // Remove avatar_url from user metadata
    const { error } = await supabase.auth.updateUser({
      data: { 
        avatar_url: null,
        avatar_is_data_url: null
      }
    });
    
    if (error) {
      throw error;
    }
  } catch (error) {
    console.error('Error clearing data URL image:', error);
    throw new Error('Failed to clear user avatar');
  }
}

/**
 * Clear the user's avatar URL in their metadata
 */
async function clearUserAvatarUrl(): Promise<void> {
  try {
    const supabase = await getSupabaseClient();
    
    // Remove avatar_url from user metadata
    const { error } = await supabase.auth.updateUser({
      data: { avatar_url: null }
    });
    
    if (error) {
      throw error;
    }
  } catch (error) {
    console.error('Error clearing user avatar URL:', error);
    throw new Error('Failed to clear user avatar');
  }
} 