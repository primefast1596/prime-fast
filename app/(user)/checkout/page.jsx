import { redirect } from 'next/navigation';

// TODO: Uncomment if needed later — Razorpay checkout page disabled (WhatsApp-first)
// Full implementation preserved in page.disabled.jsx

export default function CheckoutPage() {
  redirect('/cart');
}
