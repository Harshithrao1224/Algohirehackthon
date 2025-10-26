import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  databaseUrl: process.env.DATABASE_URL || '',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  hmacGlobalSecret: process.env.HMAC_GLOBAL_SECRET || 'dev-global-secret',
  nodeEnv: process.env.NODE_ENV || 'development'
};

if (!config.databaseUrl) {
  console.warn('[WARN] DATABASE_URL is not set. Prisma will fail to connect.');
}
