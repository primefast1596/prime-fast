import { err } from '@/lib/utils';

// TODO: Uncomment if needed later — guest wishlist merge disabled (no customer login)
// Full implementation preserved in route.disabled.js

export async function POST() {
  return err('Wishlist merge is disabled', 403);
}
