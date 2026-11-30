import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './configs/db.js';
import { clerkMiddleware } from '@clerk/express';
import { serve } from 'inngest/express';
import { inngest, functions } from "./inngest/index.js";
import showRouter from './routes/showRoutes.js';
import bookingRouter from './routes/bookingRoutes.js';
import adminRouter from './routes/adminRoutes.js';
import userRouter from './routes/userRoutes.js';
import { stripeWebhooks } from './controllers/stripeWebhooks.js';

const app = express();
const port = process.env.PORT || 3000;


// await connectDB()

//Stripe Webhooks Route
app.use('/api/stripe', express.raw({type: 'application/json'}), stripeWebhooks)

//Middleware
app.use(express.json())
app.use(cors())
app.use(clerkMiddleware())

//API Routes
app.get('/',(req, res)=> res.send('Server is Live!'))
app.use('/api/inngest', serve({ client: inngest, functions }))
app.use('/api/show', showRouter)
app.use('/api/booking', bookingRouter)
app.use('/api/admin', adminRouter)
app.use('/api/user',userRouter)

// if (!process.env.VERCEL) {
//     app.listen(port, ()=> console.log(`Server listening at http://localhost:${port}`));
// }

if (!process.env.VERCEL) {
    connectDB()
        .then(() => {
            app.listen(port, () => {
                console.log(`Server listening at http://localhost:${port}`);
            });
        })
        .catch((error) => {
            console.error('Database connection failed:', error);
            process.exit(1);
        });
}


// export default app;

export default async function handler(req, res) {
    try {
        await connectDB();
        return app(req, res);
    } catch (error) {
        console.error('Vercel Handler Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Server initialization failed',
            error: process.env.NODE_ENV === 'development'
                ? error.message
                : undefined
        });
    }
}