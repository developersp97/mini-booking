'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';
import Link from 'next/link';

export default function OnboardingReturnPage() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const router = useRouter();

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        const supabase = supabaseBrowser();
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          router.push('/auth/login');
          return;
        }

        // Get updated profile
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error || !profile) {
          setStatus('error');
          setMessage('Failed to verify onboarding status. Please try again.');
          return;
        }

        if (profile.stripe_account_id) {
          setStatus('success');
          setMessage('Onboarding completed successfully! You can now receive bookings and payments.');
          
          // Redirect to dashboard after 3 seconds
          setTimeout(() => {
            router.push('/dashboard');
          }, 3000);
        } else {
          setStatus('error');
          setMessage('Onboarding was not completed. Please try again or contact support if you continue to have issues.');
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        setStatus('error');
        setMessage('An error occurred while verifying your onboarding status. Please try again.');
      }
    };

    checkOnboardingStatus();
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-gray-900">TravelAssist</h1>
          <p className="text-gray-600 mt-2">Onboarding Status</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="text-center">
            {status === 'loading' && (
              <div className="space-y-4">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Verifying onboarding...
                  </h3>
                  <p className="text-gray-600">
                    Please wait while we confirm your setup.
                  </p>
                </div>
              </div>
            )}

            {status === 'success' && (
              <div className="space-y-4">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-green-900 mb-2">
                    Setup Complete!
                  </h3>
                  <p className="text-gray-600 mb-4">{message}</p>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm text-green-700">
                      You'll be redirected to your dashboard in a few seconds...
                    </p>
                  </div>
                </div>
              </div>
            )}

            {status === 'error' && (
              <div className="space-y-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-red-900 mb-2">
                    Setup Issue
                  </h3>
                  <p className="text-gray-600 mb-4">{message}</p>
                  <div className="space-y-3">
                    <Link href="/onboarding" className="block w-full bg-blue-600 text-white text-center py-2 rounded hover:bg-blue-700">
                      Try Again
                    </Link>
                    <Link href="/dashboard" className="block w-full border border-gray-300 text-gray-700 text-center py-2 rounded hover:bg-gray-50">
                      Go to Dashboard
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}