import { Module, Global } from '@nestjs/common';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { Redis } from '@upstash/redis';
import * as schema from './schema';

export const DRIZZLE = Symbol('DRIZZLE');
export const REDIS = Symbol('REDIS');

@Global()
@Module({
  providers: [
    {
      provide: DRIZZLE,
      useFactory: () => {
        const client = createClient({
          url: process.env.TURSO_DATABASE_URL ?? '',
          authToken: process.env.TURSO_AUTH_TOKEN ?? '',
        });
        return drizzle(client, { schema });
      },
    },
    {
      provide: REDIS,
      useFactory: () => {
        return new Redis({
          url: process.env.REDIS_URL,
          token: process.env.REDIS_TOKEN,
        });
      },
    },
  ],
  exports: [DRIZZLE, REDIS],
})
export class DatabaseModule {}