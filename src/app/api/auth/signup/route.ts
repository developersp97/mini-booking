import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export async function POST(request: NextRequest) {
  try {
    const { email, password, role } = await request.json();

    if (!email || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!['TRAVELER', 'COMPANION'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const adminSupabase = supabaseAdmin();

    // Create the user
    const { data, error } = await adminSupabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm for demo purposes
      user_metadata: {
        role: role,
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (!data.user) {
      return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
    }

    // Ensure the user is confirmed (additional step for safety)
    if (!data.user.email_confirmed_at) {
      const { error: confirmError } = await adminSupabase.auth.admin.updateUserById(
        data.user.id,
        { email_confirm: true }
      );
      
      if (confirmError) {
        console.error('Failed to confirm user email:', confirmError);
      }
    }

    // Create the profile using admin client (bypasses RLS)
    const { error: profileError } = await adminSupabase
      .from('profiles')
      .insert({
        id: data.user.id,
        email,
        role,
      });

    if (profileError) {
      // If profile creation fails, clean up the user
      await adminSupabase.auth.admin.deleteUser(data.user.id);
      return NextResponse.json({ error: 'Failed to create profile' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });

  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}