import type { Config } from 'drizzle-kit';

// For drizzle-kit 0.20.x, use 'sqlite' dialect for local generation.
// Use `npx drizzle-kit push` with TURSO_DATABASE_URL env to push to Turso.
export default {
  schema: './src/database/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL || 'file:local.db',
  },
} satisfies Config;