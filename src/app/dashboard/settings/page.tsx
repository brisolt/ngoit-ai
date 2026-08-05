'use client'

import React, { useState, useEffect } from "react";
import { 
  User, Bell, Shield, Palette, Moon, Sun, Laptop,
  Check, Save, RefreshCw, Download, Globe, EyeOff, Eye, AlertOctagon, LogOut, Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/components/ui/use-toast";
import ImageUploader from "@/components/ui/ImageUploader";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useTheme } from "@/components/ThemeProvider";

export default function SettingsPage() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("account");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    avatar_url: ""
  });

  const [securityData, setSecurityData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: ""
  });

  // Fetch user data on component mount
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/user/profile');
        
        if (!response.ok) {
          throw new Error('Failed to fetch user data');
        }
        
        const userData = await response.json();
        
        setProfileData({
          firstName: userData.first_name || "",
          lastName: userData.last_name || "",
          email: userData.email || "",
          avatar_url: userData.avatar_url || ""
        });
      } catch (error) {
        console.error('Error fetching user data:', error);
        toast({
          title: "Error",
          description: "Failed to load your profile data. Please try again later.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchUserData();
  }, [toast]);

  // Handle profile image update
  const handleImageUpload = (url: string) => {
    setProfileData({
      ...profileData,
      avatar_url: url
    });
    
    // Auto-save the profile after image upload
    handleProfileSubmit();
  };
  
  // Handle profile image deletion
  const handleImageDelete = () => {
    setProfileData({
      ...profileData,
      avatar_url: ""
    });
    
    // Auto-save the profile after image deletion
    handleProfileSubmit();
  };

  // Handle form submissions
  const handleProfileSubmit = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    
    setSaving(true);
    
    try {
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          first_name: profileData.firstName,
          last_name: profileData.lastName
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to update profile');
      }
      
      toast({
        title: "Profile updated",
        description: "Your profile information has been updated successfully."
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      
      toast({
        title: "Error",
        description: "Failed to update your profile. Please try again later.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };
  
  // Handle email change
  const handleEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const response = await fetch('/api/user/account', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: profileData.email
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to update email');
      }
      
      toast({
        title: "Email update initiated",
        description: "Check your new email address to confirm the change."
      });
    } catch (error) {
      console.error('Error updating email:', error);
      
      toast({
        title: "Error",
        description: "Failed to update your email. Please try again later.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle password change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    // Validation
    if (securityData.new_password !== securityData.confirm_password) {
      toast({
        title: "Passwords don't match",
        description: "New password and confirmation password must match.",
        variant: "destructive"
      });
      setSaving(false);
      return;
    }
    
    try {
      const response = await fetch('/api/user/account', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          currentPassword: securityData.current_password,
          newPassword: securityData.new_password
        })
      });
      
      // Handle errors
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update password');
      }
      
      // Reset form
      setSecurityData({
        current_password: "",
        new_password: "",
        confirm_password: ""
      });
      
      toast({
        title: "Password updated",
        description: "Your password has been changed successfully."
      });
    } catch (error: any) {
      console.error('Error updating password:', error);
      
      toast({
        title: "Error",
        description: error.message || "Failed to update your password. Please try again later.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle account deletion
  const handleDeleteAccount = async () => {
    try {
      const response = await fetch('/api/user/account', {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete account');
      }
      
      // Redirect to home page after successful deletion
      window.location.href = '/';
    } catch (error) {
      console.error('Error deleting account:', error);
      
      toast({
        title: "Error",
        description: "Failed to delete your account. Please try again later.",
        variant: "destructive"
      });
    }
  };

  // Generate user initials for avatar fallback
  const getUserInitials = () => {
    const first = profileData.firstName?.charAt(0) || '';
    const last = profileData.lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || 'U';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <RefreshCw className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
      <div className="container px-4 py-8 mx-auto">
        <div className="w-full mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
            <h1 className="text-3xl font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground mt-1">Manage your account preferences and application settings</p>
            </div>
            <Button className="bg-primary hover:bg-primary/90" onClick={handleProfileSubmit}>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </Button>
          </div>
          
          <div className="flex flex-col lg:flex-row gap-8">
          <Card className="lg:w-64 shrink-0 h-fit sticky top-8 dark:border-slate-800">
              <CardContent className="p-4">
                <div className="flex flex-col items-center mb-6 pt-2">
                  <Avatar className="h-24 w-24 mb-2 border-2 border-primary">
                    <AvatarImage src={profileData.avatar_url || '/placeholder.svg'} alt="Profile" />
                  <AvatarFallback className="text-2xl bg-primary/10 text-primary dark:bg-primary/20">{getUserInitials()}</AvatarFallback>
                  </Avatar>
                  
                  <ImageUploader 
                    endpoint="/api/user/profile/image"
                    onUploadComplete={handleImageUpload}
                    currentImageUrl={profileData.avatar_url}
                    onDelete={handleImageDelete}
                    className="mb-2"
                    disabled={loading}
                  />
                  
                <h3 className="font-medium text-lg text-foreground">
                    {loading ? "Loading..." : `${profileData.firstName} ${profileData.lastName}`}
                  </h3>
                <p className="text-sm text-muted-foreground">
                    {loading ? "Loading..." : profileData.email}
                  </p>
                </div>
                <div className="space-y-1">
                  <Button 
                    variant={activeTab === "account" ? "default" : "ghost"} 
                    className="w-full justify-start"
                    onClick={() => setActiveTab("account")}
                  >
                    <User className="mr-2 h-4 w-4" />
                    Account
                  </Button>
                  <Button 
                    variant={activeTab === "security" ? "default" : "ghost"} 
                    className="w-full justify-start"
                    onClick={() => setActiveTab("security")}
                  >
                    <Shield className="mr-2 h-4 w-4" />
                    Security
                  </Button>
                <Button 
                  variant={activeTab === "appearance" ? "default" : "ghost"} 
                  className="w-full justify-start"
                  onClick={() => setActiveTab("appearance")}
                >
                  <Palette className="mr-2 h-4 w-4" />
                  Appearance
                </Button>
                  <Button 
                    variant={activeTab === "danger" ? "default" : "ghost"} 
                  className="w-full justify-start text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
                    onClick={() => setActiveTab("danger")}
                  >
                    <AlertOctagon className="mr-2 h-4 w-4" />
                    Danger Zone
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            <div className="flex-1">
              {activeTab === "account" && (
              <Card className="transition-all duration-300 dark:border-slate-800">
                  <CardHeader>
                    <CardTitle>Personal Information</CardTitle>
                    <CardDescription>Update your profile details</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <form onSubmit={handleProfileSubmit} className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="grid gap-2">
                          <Label htmlFor="firstName">First Name</Label>
                          <Input 
                            id="firstName" 
                            value={profileData.firstName}
                            onChange={(e) => setProfileData({...profileData, firstName: e.target.value})}
                            placeholder="Your first name"
                            disabled={loading}
                          className="dark:bg-slate-900 dark:border-slate-700"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="lastName">Last Name</Label>
                          <Input 
                            id="lastName" 
                            value={profileData.lastName}
                            onChange={(e) => setProfileData({...profileData, lastName: e.target.value})}
                            placeholder="Your last name"
                            disabled={loading}
                          className="dark:bg-slate-900 dark:border-slate-700"
                          />
                        </div>
                      </div>
                      
                      <div className="flex justify-end">
                        <Button type="submit" disabled={saving}>
                          {saving ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                          Save Changes
                        </Button>
                      </div>
                    </form>
                    
                  <div className="pt-4 border-t border-border">
                    <h3 className="text-lg font-medium mb-4 text-foreground">Email Address</h3>
                      <form onSubmit={handleEmailChange} className="space-y-4">
                        <div className="grid gap-2">
                          <Label htmlFor="email">Email</Label>
                          <Input 
                            id="email" 
                            type="email"
                            value={profileData.email}
                            onChange={(e) => setProfileData({...profileData, email: e.target.value})}
                            placeholder="Your email address"
                            disabled={loading}
                          className="dark:bg-slate-900 dark:border-slate-700"
                          />
                        <p className="text-sm text-muted-foreground">
                            Changing your email will require verification of the new address
                          </p>
                        </div>
                        
                        <div className="flex justify-end">
                          <Button type="submit" disabled={saving}>
                            {saving ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Update Email
                          </Button>
                        </div>
                      </form>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {activeTab === "security" && (
              <Card className="dark:border-slate-800">
                  <CardHeader>
                    <CardTitle>Security Settings</CardTitle>
                    <CardDescription>Manage your password</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div className="grid gap-2">
                        <Label htmlFor="current_password">Current Password</Label>
                        <div className="relative">
                          <Input
                            id="current_password"
                            type={passwordVisible ? "text" : "password"}
                            value={securityData.current_password}
                            onChange={(e) => setSecurityData({...securityData, current_password: e.target.value})}
                          className="dark:bg-slate-900 dark:border-slate-700"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3"
                            onClick={() => setPasswordVisible(!passwordVisible)}
                          >
                            {passwordVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                          </Button>
                        </div>
                      </div>
                      
                      <div className="grid gap-2">
                        <Label htmlFor="new_password">New Password</Label>
                        <Input
                          id="new_password"
                          type="password"
                          value={securityData.new_password}
                          onChange={(e) => setSecurityData({...securityData, new_password: e.target.value})}
                        className="dark:bg-slate-900 dark:border-slate-700"
                        />
                      </div>
                      
                      <div className="grid gap-2">
                        <Label htmlFor="confirm_password">Confirm New Password</Label>
                        <Input
                          id="confirm_password"
                          type="password"
                          value={securityData.confirm_password}
                          onChange={(e) => setSecurityData({...securityData, confirm_password: e.target.value})}
                        className="dark:bg-slate-900 dark:border-slate-700"
                        />
                      </div>
                      
                      <div className="flex justify-end">
                        <Button 
                          type="submit"
                          disabled={saving || !securityData.current_password || !securityData.new_password || !securityData.confirm_password}
                        >
                          {saving ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                          Update Password
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}
            
            {activeTab === "appearance" && (
              <Card className="dark:border-slate-800">
                <CardHeader>
                  <CardTitle>Appearance Settings</CardTitle>
                  <CardDescription>Customize the app's visual theme</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium text-foreground">Theme</h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Card 
                        className={`cursor-pointer transition-all ${
                          theme === 'light' 
                            ? 'border-primary ring-2 ring-primary ring-opacity-50' 
                            : 'hover:border-muted-foreground dark:border-slate-800 dark:hover:border-slate-700'
                        }`}
                        onClick={() => setTheme('light')}
                      >
                        <CardContent className="p-6 flex flex-col items-center">
                          <div className="rounded-full bg-blue-100 p-3 mb-3">
                            <Sun className="h-6 w-6 text-blue-600" />
                          </div>
                          <h3 className="font-medium text-center">Light</h3>
                        </CardContent>
                      </Card>
                      
                      <Card 
                        className={`cursor-pointer transition-all ${
                          theme === 'dark' 
                            ? 'border-primary ring-2 ring-primary ring-opacity-50' 
                            : 'hover:border-muted-foreground dark:border-slate-800 dark:hover:border-slate-700'
                        }`}
                        onClick={() => setTheme('dark')}
                      >
                        <CardContent className="p-6 flex flex-col items-center">
                          <div className="rounded-full bg-slate-700 p-3 mb-3">
                            <Moon className="h-6 w-6 text-slate-300" />
                          </div>
                          <h3 className="font-medium text-center">Dark</h3>
                        </CardContent>
                      </Card>
                      
                      <Card 
                        className={`cursor-pointer transition-all ${
                          theme === 'system' 
                            ? 'border-primary ring-2 ring-primary ring-opacity-50' 
                            : 'hover:border-muted-foreground dark:border-slate-800 dark:hover:border-slate-700'
                        }`}
                        onClick={() => setTheme('system')}
                      >
                        <CardContent className="p-6 flex flex-col items-center">
                          <div className="rounded-full bg-gradient-to-r from-blue-100 to-slate-700 p-3 mb-3">
                            <Laptop className="h-6 w-6 text-slate-100" />
                          </div>
                          <h3 className="font-medium text-center">System</h3>
                        </CardContent>
                      </Card>
                    </div>
                    
                    <p className="text-sm text-muted-foreground mt-2">
                      {theme === 'system' 
                        ? "Your theme will automatically match your system preferences."
                        : theme === 'dark' 
                          ? "Dark theme is easier on the eyes in low-light environments."
                          : "Light theme provides better visibility in bright environments."}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
              
              {activeTab === "danger" && (
              <Card className="border-destructive/20 dark:border-red-800/30 dark:bg-slate-900/90">
                <CardHeader className="text-destructive dark:text-red-400">
                    <CardTitle>Danger Zone</CardTitle>
                  <CardDescription className="dark:text-slate-400">Irreversible account actions</CardDescription>
                  </CardHeader>
                  <CardContent>
                  <div className="p-4 rounded-md border border-destructive/20 dark:border-red-800/30 bg-destructive/5 dark:bg-red-950/10">
                    <h3 className="font-medium mb-2 text-destructive dark:text-red-400">Delete Account</h3>
                    <p className="text-muted-foreground dark:text-slate-400 text-sm mb-4">
                        This action is irreversible. All your data will be permanently deleted.
                      </p>
                      
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                        <Button variant="destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Account
                          </Button>
                        </AlertDialogTrigger>
                      <AlertDialogContent className="dark:bg-slate-900 dark:border-slate-800">
                          <AlertDialogHeader>
                          <AlertDialogTitle className="dark:text-slate-100">Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription className="dark:text-slate-300">
                              This action cannot be undone. This will permanently delete your account
                              and remove all your data from our servers.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                          <AlertDialogCancel className="dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={handleDeleteAccount}
                            className="bg-destructive hover:bg-destructive/90"
                            >
                              <LogOut className="mr-2 h-4 w-4" />
                              Yes, delete my account
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardContent>
                </Card>
              )}
          </div>
        </div>
      </div>
    </div>
  );
} 