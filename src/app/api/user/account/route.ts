import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/server-auth';
import { deleteUserAccount, updateUserPassword, updateUserEmail } from '@/lib/dal/userDal';
import { User } from '@supabase/supabase-js';

// PUT endpoint to update password
export const PUT = withAuth(async (req: NextRequest, user: User) => {
  try {
    const { currentPassword, newPassword, email } = await req.json();
    
    // If email is provided, update email
    if (email) {
      const success = await updateUserEmail(email);
      
      if (!success) {
        return NextResponse.json(
          { error: 'Failed to update email' } as { error: string } | { success: boolean },
          { status: 500 }
        );
      }
      
      return NextResponse.json({ success: true });
    }
    
    // If current password and new password are provided, update password
    if (currentPassword && newPassword) {
      try {
        const success = await updateUserPassword(currentPassword, newPassword);
        
        if (!success) {
          return NextResponse.json(
            { error: 'Failed to update password' } as { error: string } | { success: boolean },
            { status: 500 }
          );
        }
        
        return NextResponse.json({ success: true });
      } catch (error: any) {
        return NextResponse.json(
          { error: error.message } as { error: string } | { success: boolean },
          { status: 400 }
        );
      }
    }
    
    return NextResponse.json(
      { error: 'Invalid request parameters' } as { error: string } | { success: boolean },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Error updating user:', error);
    
    return NextResponse.json(
      { error: error.message || 'An error occurred' } as { error: string } | { success: boolean },
      { status: 500 }
    );
  }
});

// DELETE endpoint to delete account
export const DELETE = withAuth(async (req: NextRequest, user: User) => {
  try {
    const success = await deleteUserAccount();
    
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to delete account' } as { error: string } | { success: boolean },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting account:', error);
    
    return NextResponse.json(
      { error: error.message || 'An error occurred' } as { error: string } | { success: boolean },
      { status: 500 }
    );
  }
}); 