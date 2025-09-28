import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-08-27.basil',
});

export const stripeConnectWebhookSecret = process.env.STRIPE_CONNECT_WEBHOOK_SECRET!;