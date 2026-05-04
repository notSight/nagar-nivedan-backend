import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisClient = createClient({
    username: 'default',
    password: process.env.REDIS_PASSWORD || 'XfgoRNCWn84oi4nDoJqhlZNy7mSIEKho',
    socket: {
        host: process.env.REDIS_HOST || 'redis-17686.c8.us-east-1-3.ec2.cloud.redislabs.com',
        port: Number(process.env.REDIS_PORT) || 17686
    }
});

redisClient.on('error', err => console.log('Redis Client Error', err));

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log('Connected to Redis');
  }
};

export default redisClient;
