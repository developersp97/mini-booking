'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { User } from '@supabase/supabase-js';

interface Profile {
  id: string;
  email: string;
  role: 'TRAVELER' | 'COMPANION';
  stripe_account_id?: string;
}

interface Booking {
  id: string;
  flight_number: string;
  flight_date: string;
  help_type: string;
  amount_cents: number;
  created_at: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isNavigating, setIsNavigating] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Check for success messages
    const successParam = searchParams.get('success');
    if (successParam === 'booking-created') {
      setSuccess('Booking created successfully! A companion will be assigned soon.');
    } else if (successParam === 'payment-completed') {
      setSuccess('🎉 Payment completed successfully! Your booking is confirmed and a companion will be assigned soon.');
    }
  }, [searchParams]);

  useEffect(() => {
    const getProfile = async () => {
      try {
        const supabase = supabaseBrowser();
        
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          router.push('/auth/login');
          return;
        }

        setUser(user);

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) throw error;
        setProfile(profile);
      } catch (error) {
        console.error('Error:', error);
        router.push('/auth/login');
      } finally {
        setLoading(false);
      }
    };

    getProfile();
  }, [router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const supabase = supabaseBrowser();
      await supabase.auth.signOut();
      router.push('/auth/login');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleBackToLogin = () => {
    setIsNavigating('login');
    router.push('/auth/login');
  };

  const handleContactSupport = async () => {
    setIsNavigating('support');
    // Simulate support action - replace with actual support logic
    setTimeout(() => {
      setIsNavigating('');
      alert('Support contact would be implemented here');
    }, 1000);
  };

  const handleViewBookings = () => {
    setIsNavigating('bookings');
    // Navigate to bookings page - replace with actual route
    setTimeout(() => {
      setIsNavigating('');
      alert('View bookings page would be implemented here');
    }, 1000);
  };

  const handleCreateBooking = () => {
    setIsNavigating('create-booking');
    // Navigate to create booking page
    router.push('/booking/create');
  };

  const handleCompleteSetup = () => {
    setIsNavigating('onboarding');
    // Navigate to onboarding page
    router.push('/onboarding');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Profile Not Found</h2>
          <p className="text-gray-600 mb-4">Unable to load your profile information.</p>
          <button
            onClick={handleBackToLogin}
            disabled={isNavigating === 'login'}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isNavigating === 'login' ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Redirecting...
              </>
            ) : (
              'Back to Login'
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-semibold text-gray-900">TravelAssist</h1>
          
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">{profile.email}</p>
              <p className="text-xs text-gray-600">
                {profile.role === 'TRAVELER' ? 'Traveler' : 'Companion'}
              </p>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              size="sm"
              className="cursor-pointer"
              disabled={isLoggingOut}
            >
              {isLoggingOut ? (
                <>
                  <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin mr-2"></div>
                  Signing Out...
                </>
              ) : (
                'Sign Out'
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {success && (
          <div className="message-success mb-6">
            {success}
          </div>
        )}

        {profile.role === 'TRAVELER' ? (
          <TravelerDashboard
            profile={profile}
            onContactSupport={handleContactSupport}
            onViewBookings={handleViewBookings}
            onCreateBooking={handleCreateBooking}
            isNavigating={isNavigating}
          />
        ) : (
          <CompanionDashboard
            profile={profile}
            onCompleteSetup={handleCompleteSetup}
            isNavigating={isNavigating}
          />
        )}
      </main>
    </div>
  );
}

function TravelerDashboard({
  profile,
  onContactSupport,
  onViewBookings,
  onCreateBooking,
  isNavigating
}: {
  profile: Profile;
  onContactSupport: () => Promise<void>;
  onViewBookings: () => void;
  onCreateBooking: () => void;
  isNavigating: string;
}) {
  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Welcome back, {profile.email.split('@')[0]}!
        </h2>
        <p className="text-gray-600">Ready for your next journey? Book assistance or manage your existing travel plans.</p>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-2">Book Assistance</h3>
          <p className="text-gray-600 mb-4">Get help with your upcoming flight</p>
          <button
            onClick={onCreateBooking}
            disabled={isNavigating === 'create-booking'}
            className="block bg-blue-600 text-white text-center py-2 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed w-full flex items-center justify-center"
          >
            {isNavigating === 'create-booking' ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Creating...
              </>
            ) : (
              'Create New Booking'
            )}
          </button>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-2">Quick Support</h3>
          <p className="text-gray-600 mb-4">Need immediate help?</p>
          <button
            onClick={onContactSupport}
            disabled={isNavigating === 'support'}
            className="w-full border border-gray-300 text-gray-700 py-2 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isNavigating === 'support' ? (
              <>
                <div className="w-4 h-4 border-2 border-gray-700 border-t-transparent rounded-full animate-spin mr-2"></div>
                Contacting...
              </>
            ) : (
              'Contact Support'
            )}
          </button>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-2">Manage Trips</h3>
          <p className="text-gray-600 mb-4">View and edit your bookings</p>
          <button
            onClick={onViewBookings}
            disabled={isNavigating === 'bookings'}
            className="w-full border border-gray-300 text-gray-700 py-2 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isNavigating === 'bookings' ? (
              <>
                <div className="w-4 h-4 border-2 border-gray-700 border-t-transparent rounded-full animate-spin mr-2"></div>
                Loading...
              </>
            ) : (
              'View All Bookings'
            )}
          </button>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Recent Bookings</h3>
        <BookingsList userId={profile.id} userRole="TRAVELER" />
      </div>
    </div>
  );
}

function CompanionDashboard({
  profile,
  onCompleteSetup,
  isNavigating
}: {
  profile: Profile;
  onCompleteSetup: () => void;
  isNavigating: string;
}) {
  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Welcome, {profile.email.split('@')[0]}!
        </h2>
        <p className="text-gray-600">Help travelers and earn money by providing assistance services.</p>
      </div>

      {/* Onboarding Status */}
      {!profile.stripe_account_id ? (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
          <h3 className="font-semibold text-orange-900 mb-2">Complete Your Setup</h3>
          <p className="text-orange-800 mb-4">
            Complete your Stripe Connect setup to start receiving bookings and earning money.
          </p>
          <button
            onClick={onCompleteSetup}
            disabled={isNavigating === 'onboarding'}
            className="bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isNavigating === 'onboarding' ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Setting up...
              </>
            ) : (
              'Complete Setup Now'
            )}
          </button>
        </div>
      ) : (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="font-semibold text-green-900 mb-1">Ready to Earn!</h3>
          <p className="text-green-800">Your Stripe account is connected. You can now receive bookings and payments.</p>
        </div>
      )}

      {/* Stats */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-gray-900 mb-2">Total Earnings</h3>
          <p className="text-2xl font-bold text-green-600">$0.00</p>
          <p className="text-sm text-gray-600">This month</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-gray-900 mb-2">Completed</h3>
          <p className="text-2xl font-bold text-gray-900">0</p>
          <p className="text-sm text-gray-600">Assistance requests</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-gray-900 mb-2">Pending</h3>
          <p className="text-2xl font-bold text-gray-900">0</p>
          <p className="text-sm text-gray-600">New requests</p>
        </div>
      </div>

      {/* Assigned Bookings */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Assigned Bookings</h3>
        <p className="text-gray-600 mb-4">Travelers who need your assistance</p>
        <BookingsList userId={profile.id} userRole="COMPANION" />
      </div>
    </div>
  );
}

function BookingsList({ userId, userRole }: { userId: string; userRole: 'TRAVELER' | 'COMPANION' }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const supabase = supabaseBrowser();
        
        let query = supabase
          .from('bookings')
          .select('*');

        if (userRole === 'TRAVELER') {
          query = query.eq('traveler_id', userId);
        } else {
          query = query.eq('companion_id', userId);
        }

        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) throw error;
        setBookings(data || []);
      } catch (error) {
        console.error('Error fetching bookings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [userId, userRole]);

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <span className="text-gray-600">Loading bookings...</span>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="text-center py-8 text-gray-600">
        <p className="mb-2">No bookings yet</p>
        <p className="text-sm">
          {userRole === 'TRAVELER' 
            ? "Create your first booking to get started!" 
            : "New assistance requests will appear here."
          }
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => (
        <div key={booking.id} className="border border-gray-200 rounded-lg p-4">
          <div className="flex justify-between items-start">
            <div>
              <h4 className="font-semibold text-gray-900">Flight {booking.flight_number}</h4>
              <p className="text-sm text-gray-600 mt-1">
                {new Date(booking.flight_date).toLocaleDateString()} • {booking.help_type}
              </p>
              <p className="text-green-600 font-medium mt-1">
                ${(booking.amount_cents / 100).toFixed(2)}
              </p>
            </div>
            <div className="text-right">
              <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                Active
              </span>
              <p className="text-xs text-gray-500 mt-1">
                {new Date(booking.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}