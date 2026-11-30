import mongoose from 'mongoose';

const connectDB = async () => {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
        throw new Error('MONGODB_URI is not configured');
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    mongoose.connection.on('connected', () => console.log('Database connected'));
    await mongoose.connect(mongoUri, { dbName: 'quickshow' });
    return mongoose.connection;
}

export default connectDB;
