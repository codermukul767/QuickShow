import stripe from "stripe";
import Booking from "../models/Booking.js";
import { inngest } from "../inngest/index.js";

export const stripeWebhooks = async (request, response)=>{
    if (!process.env.STRIPE_SECRET_KEY) {
        console.error('Stripe secret key is not configured');
        return response.status(500).send('Stripe is not configured');
    }
    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
    const sig = request.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
        console.error('Stripe webhook secret is not configured');
        return response.status(500).send('Stripe webhook secret is not configured');
    }

    let event;

    try {
        event = stripeInstance.webhooks.constructEvent(request.body, sig, webhookSecret)
    } catch (error) {
        return response.status(400).send(`Webhook Error: ${error.message}`);
    }

    try {
        switch (event.type) {
            case "checkout.session.completed":
            case "checkout.session.async_payment_succeeded": {
                const session = event.data.object;
                if (event.type === "checkout.session.completed" && session.payment_status !== "paid") {
                    break;
                }

                const bookingId = session.metadata?.bookingId;
                if (!bookingId) {
                    console.error('Stripe checkout session is missing bookingId metadata');
                    break;
                }

                const booking = await Booking.findOneAndUpdate(
                    { _id: bookingId, isPaid: { $ne: true } },
                    { isPaid: true, paymentLink: "" },
                    { new: true }
                );

                if (booking) {
                    await inngest.send({
                        name: "app/show.booked",
                        data: { bookingId: booking._id.toString() }
                    });
                }
                break;
            }

            default:
                console.log('Unhandled event type:',event.type)
        }
        response.json({received: true})
    } catch (err) {
        console.error("Webhook processing error:", err);
        response.status(500).send("Internal Server Error");
    }
}