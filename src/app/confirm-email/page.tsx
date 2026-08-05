'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Mail, CheckCircle2, AlertTriangle, Loader2, ExternalLink, ArrowLeft } from 'lucide-react';
import { getSupabaseClient } from '@/lib/dal/index';
import { GradientButton } from '@/components/ui/GradientButton';
import { GlassCard } from '@/components/ui/GlassCard';
import { motion } from 'framer-motion';

// Loading component
function ConfirmEmailLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 py-20">
      <GlassCard className="p-8 w-full max-w-md flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </GlassCard>
    </div>
  );
}

function ConfirmEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const [countdown, setCountdown] = useState(60);
  const [resendDisabled, setResendDisabled] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState('');

  useEffect(() => {
    if (resendDisabled && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setResendDisabled(false);
    }
  }, [countdown, resendDisabled]);

  // Check confirmation status periodically
  useEffect(() => {
    if (!email) return;

    const checkConfirmationStatus = async () => {
      try {
        const supabase = await getSupabaseClient();
        const { data } = await supabase.auth.getUser();

        if (data?.user?.email_confirmed_at || data?.user?.confirmed_at) {
          window.location.href = '/onboarding';
        }
      } catch (error) {
        console.error('Error checking confirmation status:', error);
      }
    };

    checkConfirmationStatus();
    const interval = setInterval(checkConfirmationStatus, 10000);
    return () => clearInterval(interval);
  }, [email]);

  const handleResendEmail = async () => {
    if (!email) return;

    setResendDisabled(true);
    setCountdown(60);
    setResendError('');

    try {
      const supabase = await getSupabaseClient();
      const origin = window.location.origin;
      const redirectUrl = `${origin}/api/auth/callback?next=/onboarding`;

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: redirectUrl
        }
      });

      if (error) {
        setResendError(error.message);
        console.error('Error resending confirmation email:', error);
      } else {
        setResendSuccess(true);
        setTimeout(() => setResendSuccess(false), 5000);
      }
    } catch (error) {
      console.error('Error resending confirmation email:', error);
      setResendError('Failed to resend confirmation email');
    }
  };

  const handleCheckInbox = () => {
    let emailUrl = '';
    const domain = email.split('@')[1]?.toLowerCase();

    if (domain === 'gmail.com') emailUrl = 'https://mail.google.com/';
    else if (domain === 'yahoo.com') emailUrl = 'https://mail.yahoo.com/';
    else if (['outlook.com', 'hotmail.com', 'live.com'].includes(domain || '')) emailUrl = 'https://outlook.live.com/';
    else if (domain === 'icloud.com') emailUrl = 'https://www.icloud.com/mail/';

    if (emailUrl) window.open(emailUrl, '_blank');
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
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Check Your Email</h1>
            <p className="text-white/60">
              We&apos;ve sent a confirmation link to <span className="text-purple-400 font-medium">{email}</span>
            </p>
          </div>

          <div className="space-y-6">
            <Alert className="bg-purple-500/10 border-purple-500/20 text-purple-200">
              <AlertTriangle className="h-4 w-4 text-purple-500" />
              <AlertTitle className="text-purple-400">Verification Required</AlertTitle>
              <AlertDescription className="text-purple-200/80">
                You must verify your email before you can access your account.
                Please check your inbox and click the confirmation link.
              </AlertDescription>
            </Alert>

            <div className="space-y-4 bg-white/5 p-4 rounded-lg border border-white/10">
              <div className="flex gap-3 items-start">
                <div className="bg-purple-500/20 text-purple-400 rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5 text-sm font-bold">1</div>
                <p className="text-white/80 text-sm">Check your email inbox for a message from us</p>
              </div>
              <div className="flex gap-3 items-start">
                <div className="bg-purple-500/20 text-purple-400 rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5 text-sm font-bold">2</div>
                <p className="text-white/80 text-sm">Click the verification link in the email</p>
              </div>
              <div className="flex gap-3 items-start">
                <div className="bg-purple-500/20 text-purple-400 rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5 text-sm font-bold">3</div>
                <p className="text-white/80 text-sm">Once verified, you&apos;ll be redirected to your account</p>
              </div>
            </div>

            {resendSuccess && (
              <Alert className="bg-green-500/10 border-green-500/20 text-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <AlertTitle className="text-green-400">Success</AlertTitle>
                <AlertDescription className="text-green-200/80">
                  Confirmation email has been resent. Please check your inbox.
                </AlertDescription>
              </Alert>
            )}

            {resendError && (
              <Alert className="bg-red-500/10 border-red-500/20 text-red-200">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <AlertTitle className="text-red-400">Error</AlertTitle>
                <AlertDescription className="text-red-200/80">
                  {resendError}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col space-y-3 pt-2">
              <GradientButton
                className="w-full shadow-lg shadow-purple-500/20"
                onClick={handleCheckInbox}
              >
                Open Email Inbox <ExternalLink className="ml-2 h-4 w-4" />
              </GradientButton>

              <GradientButton
                variant="outline"
                onClick={handleResendEmail}
                disabled={resendDisabled || !email}
                className="w-full"
              >
                {resendDisabled
                  ? `Resend email (${countdown}s)`
                  : 'Resend confirmation email'}
              </GradientButton>
            </div>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}

export default function ConfirmEmailPage() {
  return (
    <Suspense fallback={<ConfirmEmailLoading />}>
      <ConfirmEmailContent />
    </Suspense>
  );
}