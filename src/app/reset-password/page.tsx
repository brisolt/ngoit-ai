'use client';

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GradientButton } from "@/components/ui/GradientButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { toast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { Loader2, Mail, Lock, ArrowRight, AlertCircle, ArrowLeft } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { motion } from "framer-motion";

// Loading component
function ResetPasswordLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 py-20">
      <GlassCard className="p-8 w-full max-w-md flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </GlassCard>
    </div>
  );
}

// Client component
function ResetPasswordContent() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [isProcessingCode, setIsProcessingCode] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClientComponentClient();

  // Check if we're in the password reset flow
  useEffect(() => {
    const errorParam = searchParams.get('error');
    const errorCode = searchParams.get('error_code');

    if (errorParam === 'access_denied' && errorCode === 'otp_expired') {
      toast({
        title: "Link expired",
        description: "Your password reset link has expired. Please request a new one.",
        variant: "destructive",
      });
      setTimeout(() => router.push('/login?error=link_expired'), 1500);
      return;
    }

    const checkForResetParams = async () => {
      let token = null;
      if (typeof window !== 'undefined') {
        const hash = window.location.hash;
        if (hash && hash.includes('error=access_denied') && hash.includes('error_code=otp_expired')) {
          toast({
            title: "Link expired",
            description: "Your password reset link has expired. Please request a new one.",
            variant: "destructive",
          });
          setTimeout(() => router.push('/login?error=link_expired'), 1500);
          return;
        }
        if (hash && hash.includes('access_token=')) {
          const accessTokenMatch = hash.match(/access_token=([^&]*)/);
          token = accessTokenMatch ? accessTokenMatch[1] : null;
        }
      }

      const code = searchParams.get('code');
      const isRecovery = searchParams.get('type') === 'recovery';

      if (token || (code && isRecovery) || code) {
        setIsProcessingCode(true);
        setIsResetMode(true);

        try {
          if (code && !token) {
            try {
              await fetch(`/api/auth/update-password?code=${code}`);
              const { data: { session } } = await supabase.auth.getSession();
              if (!session) throw new Error('Failed to establish a session');
            } catch (backendError) {
              console.error("Backend exchange error:", backendError);
              const { error } = await supabase.auth.exchangeCodeForSession(code);
              if (error) throw error;
            }
          }
          toast({
            title: "Success",
            description: "You can now set your new password",
          });
        } catch (err: unknown) {
          console.error("Error processing reset code:", err);
          setError("Invalid or expired password reset link. Please request a new one.");
          if (err instanceof Error && err.message.includes('expired')) {
            toast({
              title: "Link expired",
              description: "Your password reset link has expired. Please request a new one.",
              variant: "destructive",
            });
            setTimeout(() => router.push('/login?error=link_expired'), 2000);
          }
        } finally {
          setIsProcessingCode(false);
        }
      }
    };

    checkForResetParams();
  }, [searchParams, router, supabase.auth]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append("email", email);

      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to send reset link");
      }

      toast({
        title: "Reset link sent",
        description: "If your email is registered with us, you will receive a password reset link.",
      });
      setIsSubmitted(true);
    } catch (error) {
      console.error("Reset password error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send reset link",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      });
      setIsLoading(false);
      setError("Passwords do not match");
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Error",
        description: "Password must be at least 6 characters long",
        variant: "destructive",
      });
      setIsLoading(false);
      setError("Password must be at least 6 characters long");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("password", newPassword);

      const response = await fetch("/api/auth/update-password", {
        method: "POST",
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update password");
      }

      toast({
        title: "Success",
        description: "Your password has been updated successfully",
        variant: "default",
      });

      await supabase.auth.signOut();
      setTimeout(() => router.push("/login"), 2000);
    } catch (error) {
      console.error("Update password error:", error);
      setError(error instanceof Error ? error.message : "Failed to update password");
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 py-20">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/20 blur-[100px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/20 blur-[100px] animate-pulse delay-1000" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <Link href="/login" className="inline-flex items-center text-white/50 hover:text-white mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Login
        </Link>

        <GlassCard className="p-8 sm:p-10">
          {isProcessingCode ? (
            <div className="flex flex-col items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-purple-500 mb-4" />
              <p className="text-white/60">Verifying your reset link...</p>
            </div>
          ) : isSubmitted && !isResetMode ? (
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                <div className="h-16 w-16 bg-purple-500/10 rounded-full flex items-center justify-center border border-purple-500/20">
                  <Mail className="h-8 w-8 text-purple-400" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white">Check Your Email</h2>
                <p className="text-white/70">
                  If your email address is registered with us, you&apos;ll receive a password reset link shortly.
                </p>
              </div>
              <p className="text-sm text-white/50">
                The link will expire in 10 minutes.
              </p>
              <GradientButton
                variant="outline"
                onClick={() => router.push('/login')}
                className="w-full"
              >
                Return to Login
              </GradientButton>
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold mb-2">{isResetMode ? "Reset Password" : "Forgot Password"}</h1>
                <p className="text-white/60">
                  {isResetMode ? "Create a new password for your account" : "Enter your email to receive a reset link"}
                </p>
              </div>

              {error && (
                <Alert className="mb-6 bg-red-500/10 border-red-500/20 text-red-200">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <AlertDescription className="ml-2">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              {isResetMode ? (
                <form className="space-y-6" onSubmit={handleSetNewPassword}>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80 ml-1">New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80 ml-1">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>
                  <GradientButton
                    type="submit"
                    className="w-full shadow-lg shadow-purple-500/20"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        Updating Password...
                      </>
                    ) : (
                      'Update Password'
                    )}
                  </GradientButton>
                </form>
              ) : (
                <form className="space-y-6" onSubmit={handleRequestReset}>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80 ml-1">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white placeholder:text-white/30 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all"
                        placeholder="name@example.com"
                        required
                      />
                    </div>
                  </div>
                  <GradientButton
                    type="submit"
                    className="w-full shadow-lg shadow-purple-500/20"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        Sending Link...
                      </>
                    ) : (
                      'Send Reset Link'
                    )}
                  </GradientButton>
                </form>
              )}
            </>
          )}
        </GlassCard>
      </motion.div>
      <Toaster />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordLoading />}>
      <ResetPasswordContent />
    </Suspense>
  );
}