import { err } from '@/lib/utils';

// TODO: Uncomment if needed later — guest cart merge disabled (no customer login)
// Full implementation preserved in route.disabled.js

export async function POST() {
  return err('Cart merge is disabled', 403);
}
