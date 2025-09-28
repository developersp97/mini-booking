import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { stripe } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const { flightNumber, flightDate, helpType } = await request.json();

    // Get authenticated user
    const supabase = await supabaseServer();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError) {
      console.error('Auth error:', authError);
      return NextResponse.json({ error: 'Authentication failed' }, { status: 401 });
    }

    if (!user) {
      console.error('No user found in session');
      return NextResponse.json({ error: 'Please sign in to create a booking' }, { status: 401 });
    }

    // Verify user is a traveler
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profileError || !profile || profile.role !== 'TRAVELER') {
      return NextResponse.json({ error: 'Only travelers can create bookings' }, { status: 403 });
    }

    // Find an available companion (for demo purposes, just pick the first one)
    const adminSupabase = supabaseAdmin();
    const { data: companions, error: companionError } = await adminSupabase
      .from('profiles')
      .select('id, stripe_account_id')
      .eq('role', 'COMPANION')
      .not('stripe_account_id', 'is', null)
      .limit(1);

    if (companionError) {
      console.error('Error finding companion:', companionError);
      return NextResponse.json({ error: 'Failed to find available companion' }, { status: 500 });
    }

    const companion = companions?.[0];
    if (!companion) {
      return NextResponse.json({ error: 'No available companions at this time' }, { status: 400 });
    }

    const amountCents = 5000; // $50
    const applicationFeeCents = 500; // $5

    // Check if companion account has transfer capability
    let paymentIntent;
    try {
      const account = await stripe.accounts.retrieve(companion.stripe_account_id);
      const hasTransferCapability = account.capabilities?.transfers === 'active';

      if (hasTransferCapability) {
        // Full Connect payment with transfer
        paymentIntent = await stripe.paymentIntents.create({
          amount: amountCents + applicationFeeCents,
          currency: 'usd',
          application_fee_amount: applicationFeeCents,
          transfer_data: {
            destination: companion.stripe_account_id,
          },
          metadata: {
            flight_number: flightNumber,
            flight_date: flightDate,
            help_type: helpType,
            traveler_id: user.id,
            companion_id: companion.id,
          },
        });
      } else {
        // Fallback: Direct payment without transfer (for testing)
        console.log('⚠️ Companion account not ready for transfers, using direct payment for testing');
        paymentIntent = await stripe.paymentIntents.create({
          amount: amountCents + applicationFeeCents,
          currency: 'usd',
          metadata: {
            flight_number: flightNumber,
            flight_date: flightDate,
            help_type: helpType,
            traveler_id: user.id,
            companion_id: companion.id,
            transfer_pending: 'true', // Flag for later transfer when account is ready
          },
        });
      }
    } catch (error) {
      console.error('Error checking account capabilities:', error);
      // Fallback to direct payment
      paymentIntent = await stripe.paymentIntents.create({
        amount: amountCents + applicationFeeCents,
        currency: 'usd',
        metadata: {
          flight_number: flightNumber,
          flight_date: flightDate,
          help_type: helpType,
          traveler_id: user.id,
          companion_id: companion.id,
          transfer_pending: 'true',
        },
      });
    }

    // Create booking in database
    const { data: booking, error: bookingError } = await adminSupabase
      .from('bookings')
      .insert({
        traveler_id: user.id,
        companion_id: companion.id,
        flight_number: flightNumber,
        flight_date: flightDate,
        help_type: helpType,
        stripe_payment_intent_id: paymentIntent.id,
        amount_cents: amountCents,
        application_fee_cents: applicationFeeCents,
      })
      .select()
      .single();

    if (bookingError) {
      console.error('Error creating booking:', bookingError);
      return NextResponse.json({ error: 'Failed to create booking' }, { status: 500 });
    }

    // Get companion details for SMS
    const { data: companionProfile } = await adminSupabase
      .from('profiles')
      .select('email')
      .eq('id', companion.id)
      .single();

    // Log notifications in Postmark and Twilio format
    const emailNotification = {
      booking_id: booking.id,
      payload: {
        type: 'email_postmark',
        To: user.email,
        Subject: `Booking Confirmation - Flight ${flightNumber}`,
        HtmlBody: `
          <h2>Booking Confirmed!</h2>
          <p>Dear Traveler,</p>
          <p>Your booking for <strong>${helpType}</strong> assistance has been confirmed for:</p>
          <ul>
            <li><strong>Flight:</strong> ${flightNumber}</li>
            <li><strong>Date:</strong> ${flightDate}</li>
            <li><strong>Service:</strong> ${helpType}</li>
            <li><strong>Amount:</strong> $${((amountCents + applicationFeeCents) / 100).toFixed(2)}</li>
          </ul>
          <p>Booking ID: ${booking.id}</p>
          <p>We'll connect you with your companion shortly.</p>
          <p>Safe travels!</p>
        `,
        From: 'noreply@yourapp.com',
        Tag: 'booking-confirmation'
      }
    };

    const smsNotification = {
      booking_id: booking.id,
      payload: {
        type: 'sms_twilio',
        To: '+1234567890', // Demo companion phone - in real app, get from companion profile
        Body: `🛫 New Booking Alert!\n\nFlight: ${flightNumber}\nDate: ${flightDate}\nService: ${helpType}\nBooking: ${booking.id}\n\nLogin to accept this booking.`,
        From: '+1987654321' // Your Twilio phone number
      }
    };

    // Insert notifications
    await adminSupabase
      .from('notification_logs')
      .insert([emailNotification, smsNotification]);

    // Console log for development visibility
    console.log('📧 Email Notification (Postmark format):', JSON.stringify(emailNotification.payload, null, 2));
    console.log('📱 SMS Notification (Twilio format):', JSON.stringify(smsNotification.payload, null, 2));

    return NextResponse.json({
      success: true,
      booking: booking,
      paymentIntent: {
        id: paymentIntent.id,
        client_secret: paymentIntent.client_secret,
      },
    });

  } catch (error) {
    console.error('Error creating booking:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}