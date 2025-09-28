'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { supabaseBrowser } from '@/lib/supabase-browser';
import Link from 'next/link';

// Initialize Stripe
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

interface BookingDetails {
  id: string;
  flight_number: string;
  flight_date: string;
  help_type: string;
  amount_cents: number;
  application_fee_cents: number;
  stripe_payment_intent_id: string;
}

export default function PaymentPage() {
  return (
    <Elements stripe={stripePromise}>
      <PaymentForm />
    </Elements>
  );
}

function PaymentForm() {
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [clientSecret, setClientSecret] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const loadBookingDetails = () => {
      try {
        // Get booking details from URL params
        const bookingData = searchParams.get('booking');
        const clientSecretParam = searchParams.get('client_secret');

        if (!bookingData || !clientSecretParam) {
          setError('Missing booking information. Please try creating your booking again.');
          return;
        }

        const parsedBooking = JSON.parse(decodeURIComponent(bookingData));
        setBooking(parsedBooking);
        setClientSecret(clientSecretParam);
      } catch (err) {
        console.error('Error loading booking details:', err);
        setError('Invalid booking information. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadBookingDetails();
  }, [searchParams]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!stripe || !elements || !clientSecret) {
      setError('Payment system not ready. Please refresh and try again.');
      return;
    }

    setProcessing(true);
    setError('');

    const cardElement = elements.getElement(CardElement);
    
    if (!cardElement) {
      setError('Card element not found. Please refresh and try again.');
      setProcessing(false);
      return;
    }

    try {
      // Confirm the payment with Stripe
      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: 'Traveler',
          },
        },
      });

      if (stripeError) {
        console.error('Stripe error:', stripeError);
        throw new Error(stripeError.message || 'Payment failed');
      }

      if (paymentIntent?.status === 'succeeded') {
        setSuccess('Payment successful! Redirecting to your dashboard...');
        
        // Log successful payment
        console.log('✅ Payment succeeded:', paymentIntent.id);
        
        setTimeout(() => {
          router.push('/dashboard?success=payment-completed');
        }, 2000);
      } else {
        throw new Error('Payment was not successful. Please try again.');
      }
    } catch (err: any) {
      console.error('Payment error:', err);
      setError(err.message || 'Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (error && !booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Payment Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/dashboard" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Back to Dashboard
          </Link>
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
            <h1 className="text-xl font-semibold text-gray-900">Complete Payment</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Payment Form */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Payment Details</h2>
              <p className="text-gray-600">Enter your card information to complete your booking</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-3">
                    Card Information
                  </label>
                  <div className="border border-gray-300 rounded-md p-4 bg-white">
                    <CardElement
                      options={{
                        style: {
                          base: {
                            fontSize: '16px',
                            color: '#374151',
                            fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                            '::placeholder': {
                              color: '#9CA3AF',
                            },
                          },
                          invalid: {
                            color: '#EF4444',
                          },
                        },
                        hidePostalCode: false,
                      }}
                    />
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
                  disabled={!stripe || processing || success}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center font-medium"
                >
                  {processing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Processing Payment...
                    </>
                  ) : success ? (
                    '✅ Payment Successful!'
                  ) : (
                    `Pay $${booking ? ((booking.amount_cents + booking.application_fee_cents) / 100).toFixed(2) : '55.00'}`
                  )}
                </button>
              </form>

              {/* Test Card Info */}
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">🧪 Test Payment Cards</h4>
                <div className="text-sm text-blue-800 space-y-1">
                  <p><strong>✅ Success:</strong> 4242 4242 4242 4242</p>
                  <p><strong>❌ Decline:</strong> 4000 0000 0000 0002</p>
                  <p><strong>💰 Insufficient Funds:</strong> 4000 0000 0000 9995</p>
                  <p className="text-xs mt-2">Use any valid future expiration date and any 3-digit CVC</p>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Summary */}
          <div className="space-y-6">
            {booking && (
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Booking Summary</h3>
                
                <div className="space-y-3">
                  <div>
                    <p className="font-medium text-gray-900">✈️ Flight {booking.flight_number}</p>
                    <p className="text-sm text-gray-600">
                      📅 {new Date(booking.flight_date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>

                  <div className="border-t pt-3">
                    <p className="font-medium text-gray-900">🤝 {booking.help_type}</p>
                    <p className="text-sm text-gray-600">Professional assistance service</p>
                  </div>
                </div>
              </div>
            )}

            {/* Pricing */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">💰 Payment Breakdown</h3>
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Service fee</span>
                  <span className="font-medium">
                    ${booking ? (booking.amount_cents / 100).toFixed(2) : '50.00'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Platform fee</span>
                  <span className="font-medium">
                    ${booking ? (booking.application_fee_cents / 100).toFixed(2) : '5.00'}
                  </span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Total Amount</span>
                    <span className="text-green-600">
                      ${booking ? ((booking.amount_cents + booking.application_fee_cents) / 100).toFixed(2) : '55.00'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Info */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
              <h3 className="font-medium text-gray-900 mb-2">🔒 Secure Payment</h3>
              <p className="text-sm text-gray-600 mb-2">
                Your payment is processed securely by Stripe
              </p>
              <p className="text-xs text-gray-500">
                We never store your card information
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}