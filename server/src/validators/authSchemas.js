import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, { error: 'Email is required.' })
    .max(254)
    .refine((v) => z.email().safeParse(v).success, { error: 'Invalid email address.' }),
  password: z.string().min(1, { error: 'Password is required.' }).max(200),
});

