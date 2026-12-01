import { err } from '@/lib/utils';

// TODO: Uncomment if needed later — Razorpay create-order disabled (WhatsApp-first commerce)
// Full implementation preserved in route.disabled.js

export async function POST() {
  return err('Payments are disabled', 403);
}
