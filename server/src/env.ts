import 'dotenv/config'
import { z } from 'zod'
export const config = z
  .object({
    PORT: z.coerce.number().int().positive().max(65535).default(5000),
    NODE_ENV: z.enum(['development', 'test', 'production']),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\/.+/),
    JWT_SECRET: z
      .string()
      .min(32)
      .refine((s) => !s.startsWith('replace_')),
    JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d{0,3}[dhm]$/),
    CLIENT_URL: z
      .string()
      .url()
      .refine((s) => new URL(s).origin === s),
  })
  .refine((x) => x.NODE_ENV !== 'production' || x.CLIENT_URL.startsWith('https://'))
export const env = config.parse(process.env)
