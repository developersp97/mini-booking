'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';
import type { User } from '@supabase/supabase-js';

interface Profile {
  id: string;
  email: string;
  role: 'TRAVELER' | 'COMPANION';
  stripe_account_id?: string;
}

export default function DashboardPage() {
  const [, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const getProfile = async () => {
      try {
        const supabase = supabaseBrowser();
        
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          router.push('/auth/login');
          return;
        }

        setUser(user);

        // Get profile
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
    const supabase = supabaseBrowser();
    await supabase.auth.signOut();
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Loading...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Profile not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold">Mini Booking</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">{profile.email}</span>
              <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                {profile.role}
              </span>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {profile.role === 'TRAVELER' ? (
            <TravelerDashboard profile={profile} />
          ) : (
            <CompanionDashboard profile={profile} />
          )}
        </div>
      </main>
    </div>
  );
}

function TravelerDashboard({ profile }: { profile: Profile }) {
  return (
    <div className="space-y-6">
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            Welcome, Traveler!
          </h2>
          <p className="text-gray-600 mb-4">
            Create a new booking to get assistance with your travel needs.
          </p>
          <a
            href="/booking/create"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Create New Booking
          </a>
        </div>
      </div>
      
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Your Bookings
          </h3>
          <BookingsList userId={profile.id} userRole="TRAVELER" />
        </div>
      </div>
    </div>
  );
}

function CompanionDashboard({ profile }: { profile: Profile }) {
  return (
    <div className="space-y-6">
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            Welcome, Companion!
          </h2>
          {!profile.stripe_account_id ? (
            <div>
              <p className="text-gray-600 mb-4">
                Complete your Stripe Connect onboarding to start receiving bookings.
              </p>
              <a
                href="/onboarding"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Complete Onboarding
              </a>
            </div>
          ) : (
            <p className="text-green-600">
              ✓ Stripe account connected! You can now receive bookings.
            </p>
          )}
        </div>
      </div>
      
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Assigned Bookings
          </h3>
          <BookingsList userId={profile.id} userRole="COMPANION" />
        </div>
      </div>
    </div>
  );
}

interface Booking {
  id: string;
  flight_number: string;
  flight_date: string;
  help_type: string;
  amount_cents: number;
  created_at: string;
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
    return <div>Loading bookings...</div>;
  }

  if (bookings.length === 0) {
    return <div className="text-gray-500">No bookings found.</div>;
  }

  return (
    <div className="space-y-3">
      {bookings.map((booking) => (
        <div key={booking.id} className="border border-gray-200 rounded-lg p-4">
          <div className="flex justify-between items-start">
            <div>
              <p className="font-medium">Flight {booking.flight_number}</p>
              <p className="text-sm text-gray-600">
                {booking.flight_date} • {booking.help_type}
              </p>
              <p className="text-sm text-gray-500">
                Amount: ${(booking.amount_cents / 100).toFixed(2)}
              </p>
            </div>
            <div className="text-sm text-gray-500">
              {new Date(booking.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}