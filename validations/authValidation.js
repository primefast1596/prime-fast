import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  // TODO: Uncomment if needed later — store customer portal login
  // portal: z.enum(['admin', 'store']).optional(),
  portal: z.enum(['admin']).optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});