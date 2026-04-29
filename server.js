import app from './src/index.js';
import dotenv from 'dotenv';
import { connectDB } from './src/config/db.js';
import { connectRedis } from './src/config/redis.js';


dotenv.config();

const start = async () => {
  try {
    await connectDB();
    await connectRedis();

    const PORT = process.env.PORT;
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Startup error:', error);
    process.exit(1);
  }
};

start();