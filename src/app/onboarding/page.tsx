'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';
import Link from 'next/link';

export default function OnboardingPage() {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<{ id: string; role: string; stripe_account_id?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      const supabase = supabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push('/auth/login');
        return;
      }

      // Get profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!profile || profile.role !== 'COMPANION') {
        router.push('/dashboard');
        return;
      }

      setUser(user);
      setProfile(profile);

      // If already onboarded, redirect to dashboard
      if (profile.stripe_account_id) {
        router.push('/dashboard');
      }
    };

    checkUser();
  }, [router]);

  const handleStartOnboarding = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/onboarding/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to start onboarding');
      }

      setSuccess('Redirecting to Stripe Connect...');
      // Redirect to Stripe Connect onboarding
      window.location.href = result.url;
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError('Failed to start onboarding. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <Link href="/dashboard" className="text-blue-600 hover:text-blue-800">
              ← Back to Dashboard
            </Link>
            <h1 className="text-xl font-semibold text-gray-900">Companion Setup</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Setup */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Complete Your Companion Setup</h2>
              <p className="text-gray-600">
                Connect your Stripe account to start receiving bookings and payments from travelers
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Stripe Connect Setup</h3>
              <p className="text-gray-600 mb-6">Secure payment processing powered by Stripe</p>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h4 className="font-medium text-blue-900 mb-3">What happens next?</h4>
                <div className="space-y-2 text-sm text-blue-800">
                  <div>• Redirect to Stripe for account creation</div>
                  <div>• Provide business information and bank details</div>
                  <div>• Complete identity verification</div>
                  <div>• Start receiving bookings immediately</div>
                </div>
              </div>

              {error && (
                <div className="message-error">
                  {error}
                </div>
              )}

              {success && (
                <div className="message-success">
                  {success}
                </div>
              )}

              <button 
                onClick={handleStartOnboarding}
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Setting up your account...' : 'Connect with Stripe'}
              </button>

              <p className="text-xs text-gray-500 text-center mt-4">
                This is a test environment. No real money will be processed.
              </p>
            </div>
          </div>

          {/* Benefits */}
          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Companion Benefits</h3>
              
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900">Instant Payments</h4>
                  <p className="text-sm text-gray-600">Get paid immediately after completing assistance</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Flexible Schedule</h4>
                  <p className="text-sm text-gray-600">Work when you want, where you want</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Help Travelers</h4>
                  <p className="text-sm text-gray-600">Make travel easier for people who need assistance</p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
              <h3 className="font-medium text-gray-900 mb-2">Secure & Protected</h3>
              <p className="text-sm text-gray-600">
                Your financial information is secured by Stripe's bank-level security
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}