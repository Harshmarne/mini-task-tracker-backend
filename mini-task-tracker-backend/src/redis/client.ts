import redis from 'redis';

const REDIS_URL = process.env.REDIS_URL;
const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = Number(process.env.REDIS_PORT || 6379);

export const redisClient = redis.createClient(
  REDIS_URL
    ? {
        url: REDIS_URL,
      }
    : {
        host: REDIS_HOST,
        port: REDIS_PORT,
      },
);

redisClient.on('error', (err) => {
  // eslint-disable-next-line no-console
  console.error('Redis client error', err);
});

