import mongoose from 'mongoose';

export const connectDB = async (customUri) => {
  const uri = customUri || process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  try {
    const conn = await mongoose.connect(uri, {
      autoIndex: true, // Build indexes automatically in development
    });

    console.log(`🍃 [MongoDB] Connected to database: ${conn.connection.name} @ ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`❌ [MongoDB] Connection error: ${error.message}`);
    throw error;
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    console.log('🍃 [MongoDB] Disconnected gracefully');
  } catch (error) {
    console.error(`❌ [MongoDB] Disconnection error: ${error.message}`);
  }
};

// Event listeners
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️ [MongoDB] Connection lost');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 [MongoDB] Reconnected successfully');
});

export default connectDB;

