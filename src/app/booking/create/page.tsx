'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';
import Link from 'next/link';

const HELP_TYPES = [
  {
    value: 'Boarding Help',
    label: 'Boarding Help',
    description: 'Assistance with boarding procedures and seat finding'
  },
  {
    value: 'Baggage Claim',
    label: 'Baggage Claim',
    description: 'Help with collecting and transporting luggage'
  },
  {
    value: 'Wheelchair Assist',
    label: 'Wheelchair Assist',
    description: 'Wheelchair assistance and mobility support'
  }
];

export default function CreateBookingPage() {
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [flightNumber, setFlightNumber] = useState('');
  const [flightDate, setFlightDate] = useState('');
  const [helpType, setHelpType] = useState(HELP_TYPES[0].value);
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

      // Check if user is a traveler
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (!profile || profile.role !== 'TRAVELER') {
        router.push('/dashboard');
        return;
      }

      setUser(user);
    };

    checkUser();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (!flightNumber || !flightDate || !helpType) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    // Validate flight date is in the future
    const selectedDate = new Date(flightDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      setError('Flight date must be in the future');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          flightNumber,
          flightDate,
          helpType,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        // Handle specific error cases
        if (response.status === 401) {
          setError('Your session has expired. Please sign in again.');
          setTimeout(() => {
            router.push('/auth/login');
          }, 2000);
          return;
        }
        throw new Error(result.error || 'Failed to create booking');
      }

      // Check if we have the required data for payment
      if (!result.booking || !result.paymentIntent || !result.paymentIntent.client_secret) {
        throw new Error('Invalid response from server. Missing payment information.');
      }

      setSuccess('Booking created! Redirecting to payment...');
      
      // Prepare booking data for payment page
      const bookingData = encodeURIComponent(JSON.stringify(result.booking));
      const clientSecret = result.paymentIntent.client_secret;
      
      setTimeout(() => {
        router.push(`/booking/payment?booking=${bookingData}&client_secret=${clientSecret}`);
      }, 1500);
    } catch (error: unknown) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError('Failed to create booking. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying access...</p>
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
            <h1 className="text-xl font-semibold text-gray-900">Book Assistance</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Booking Form */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Get Travel Assistance</h2>
              <p className="text-gray-600">Book help from verified companions for your upcoming flight</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Flight Details</h3>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="flightNumber" className="block text-sm font-medium text-gray-900 mb-1">
                      Flight Number
                    </label>
                    <input
                      id="flightNumber"
                      required
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      placeholder="e.g., AA123, UA456"
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      disabled={loading}
                    />
                  </div>

                  <div>
                    <label htmlFor="flightDate" className="block text-sm font-medium text-gray-900 mb-1">
                      Flight Date
                    </label>
                    <input
                      id="flightDate"
                      type="date"
                      required
                      value={flightDate}
                      onChange={(e) => setFlightDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* Assistance Type Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-3">
                    Type of Assistance Needed
                  </label>
                  <div className="space-y-3">
                    {HELP_TYPES.map((type) => (
                      <label
                        key={type.value}
                        className={`block p-4 border rounded-lg cursor-pointer transition-colors ${
                          helpType === type.value
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <input
                          type="radio"
                          name="helpType"
                          value={type.value}
                          checked={helpType === type.value}
                          onChange={(e) => setHelpType(e.target.value)}
                          className="sr-only"
                        />
                        <div>
                          <h4 className="font-medium text-gray-900">{type.label}</h4>
                          <p className="text-sm text-gray-600 mt-1">{type.description}</p>
                        </div>
                      </label>
                    ))}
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
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {loading ? 'Creating Your Booking...' : 'Create Booking'}
                </button>
              </form>
            </div>
          </div>

          {/* Booking Summary */}
          <div className="space-y-6">
            {/* Current Selection */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Booking Summary</h3>
              
              {flightNumber && (
                <div className="mb-4">
                  <p className="font-medium text-gray-900">Flight {flightNumber}</p>
                  <p className="text-sm text-gray-600">
                    {flightDate ? new Date(flightDate).toLocaleDateString() : 'Date not selected'}
                  </p>
                </div>
              )}

              <div className="mb-4">
                <p className="font-medium text-gray-900">{helpType}</p>
                <p className="text-sm text-gray-600">Professional assistance</p>
              </div>
            </div>

            {/* Pricing */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Pricing</h3>
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Service fee</span>
                  <span className="font-medium">$50.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Platform fee</span>
                  <span className="font-medium">$5.00</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Total</span>
                    <span className="text-green-600">$55.00</span>
                  </div>
                </div>
              </div>
              
              <div className="mt-4 p-3 bg-white rounded border">
                <p className="text-xs text-gray-600">
                  Payment will be processed when a verified companion accepts your booking
                </p>
              </div>
            </div>

            {/* Security Info */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
              <h3 className="font-medium text-gray-900 mb-2">Secure & Protected</h3>
              <p className="text-sm text-gray-600">
                All companions are verified and payments are secured by Stripe
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}