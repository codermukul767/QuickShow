// // import mongoose from 'mongoose';

// // const connectDB = async () => {
// //     const mongoUri = process.env.MONGODB_URI;
// //     if (!mongoUri) {
// //         throw new Error('MONGODB_URI is not configured');
// //     }

// //     if (mongoose.connection.readyState === 1) {
// //         return mongoose.connection;
// //     }

// //     mongoose.connection.on('connected', () => console.log('Database connected'));
// //     await mongoose.connect(mongoUri, { dbName: 'quickshow' });
// //     return mongoose.connection;
// // }

// // export default connectDB;
// import mongoose from 'mongoose';

// let cached = globalThis.mongooseConnection;

// if (!cached) {
//     cached = globalThis.mongooseConnection = {
//         conn: null,
//         promise: null
//     };
// }

// const connectDB = async () => {
//     const mongoUri = process.env.MONGODB_URI;

//     if (!mongoUri) {
//         throw new Error('MONGODB_URI is not configured');
//     }

//     if (cached.conn && mongoose.connection.readyState === 1) {
//         return cached.conn;
//     }

//     if (!cached.promise) {
//         cached.promise = mongoose.connect(mongoUri, {
//             dbName: 'quickshow',
//             serverSelectionTimeoutMS: 10000
//         }).then((mongooseInstance) => {
//             console.log('Database connected successfully');
//             return mongooseInstance;
//         }).catch((error) => {
//             cached.promise = null;
//             throw error;
//         });
//     }

//     cached.conn = await cached.promise;
//     return cached.conn;
// };

// export default connectDB;

import mongoose from 'mongoose';

let cached = globalThis.mongooseConnection;

if (!cached) {
    cached = globalThis.mongooseConnection = {
        conn: null,
        promise: null
    };
}

const connectDB = async () => {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error('MONGODB_URI is not configured');
    }

    if (mongoose.connection.readyState === 1 && cached.conn) {
        return cached.conn;
    }

    if (!cached.promise) {
        cached.promise = mongoose.connect(mongoUri, {
            dbName: 'quickshow',
            serverSelectionTimeoutMS: 10000
        })
        .then((mongooseInstance) => {
            cached.conn = mongooseInstance;
            console.log('MongoDB connected successfully');
            return mongooseInstance;
        })
        .catch((error) => {
            cached.promise = null;
            cached.conn = null;
            console.error('MongoDB connection error:', error.message);
            throw error;
        });
    }

    return await cached.promise;
};

export default connectDB;
