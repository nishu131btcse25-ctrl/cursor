import type { Config } from 'drizzle-kit';

export default {
  schema: './src/models/schema.ts',
  out: './drizzle',
  driver: 'pg',
  dbCredentials: {
    connectionString: process.env.DATABASE_URL || 'postgresql://signedge:signedge@localhost:5432/signedge',
  },
  verbose: true,
  strict: true,
} satisfies Config;