import { createClient } from 'redis';

const redisClient = createClient({
    username: 'default',
    password: 'XfgoRNCWn84oi4nDoJqhlZNy7mSIEKho',
    socket: {
        host: 'redis-17686.c8.us-east-1-3.ec2.cloud.redislabs.com',
        port: 17686
    }
});

redisClient.on('error', err => console.log('Redis Client Error', err));

await redisClient.connect();

await redisClient.set('foo', 'bar');
const result = await redisClient.get('foo');
// console.log(result)  // >>> bar

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log('Connected to Redis');
  }
};

export default redisClient;
