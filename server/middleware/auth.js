import { clerkClient } from "@clerk/express";
import User from "../models/User.js";

export const protectUser = async (req, res, next) => {
    let userId;
    try {
        ({ userId } = req.auth());
    } catch {
        return res.status(401).json({ success: false, message: "Authentication required" });
    }

    if (!userId) {
        return res.status(401).json({ success: false, message: "Authentication required" });
    }

    try {
        if (await User.exists({ _id: userId })) {
            return next();
        }
    } catch (error) {
        console.error("Unable to check MongoDB for authenticated user:", error);
        return res.status(500).json({ success: false, message: "Could not check the account in the database" });
    }

    let clerkUser;
    try {
        clerkUser = await clerkClient.users.getUser(userId);
    } catch (error) {
        console.error("Unable to load authenticated Clerk user:", error);
        return res.status(503).json({ success: false, message: "Could not verify this account with Clerk" });
    }

    const email = clerkUser.emailAddresses.find(
        (address) => address.id === clerkUser.primaryEmailAddressId
    )?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress;

    if (!email) {
        return res.status(422).json({ success: false, message: "This account does not have an email address" });
    }

    const name = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || email;

    try {
        await User.findByIdAndUpdate(
            userId,
            { $set: { name, email, image: clerkUser.imageUrl } },
            { upsert: true, runValidators: true }
        );
    } catch (error) {
        console.error("Unable to sync authenticated user to MongoDB:", error);
        return res.status(500).json({ success: false, message: "Could not sync this account to the database" });
    }

    return next();
};

export const protectAdmin = async (req, res, next)=>{
    let userId;
    try {
        ({ userId } = req.auth());
        if (!userId) {
            const reason = res.getHeader('x-clerk-auth-reason');
            const clerkMessage = res.getHeader('x-clerk-auth-message');
            console.error('Clerk rejected admin request authentication:', {
                reason: typeof reason === 'string' ? reason : 'unknown',
                message: typeof clerkMessage === 'string' ? clerkMessage : undefined,
            });

            const detail = typeof reason === 'string' ? ` (${reason})` : '';
            return res.status(401).json({
                success: false,
                message: `Clerk rejected the session${detail}. Sign out and sign back in. If the session is still rejected, verify that the client publishable key and server secret key belong to the same Clerk instance.`,
            });
        }

    } catch (error) {
        console.error('Unable to read Clerk authentication:', error);
        return res.status(401).json({ success: false, message: "Authentication required" });
    }

    try {
        const user = await clerkClient.users.getUser(userId);
        if (user.privateMetadata?.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'This Clerk account does not have private metadata role set to "admin".',
            });
        }
    } catch (error) {
        console.error('Unable to verify admin role with Clerk:', error);
        return res.status(503).json({
            success: false,
            message: 'Could not verify this account with Clerk. Ensure the client publishable key and server secret key use the same Clerk instance.',
        });
    }

    return next();
}
