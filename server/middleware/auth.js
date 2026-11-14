import { clerkClient } from "@clerk/express";

export const protectUser = (req, res, next) => {
    try {
        if (!req.auth().userId) {
            return res.status(401).json({ success: false, message: "Authentication required" });
        }
        next();
    } catch {
        return res.status(401).json({ success: false, message: "Authentication required" });
    }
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
