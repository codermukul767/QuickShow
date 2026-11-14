import { inngest } from "../inngest/index.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import mongoose from "mongoose";
import stripe from 'stripe';

export const createBooking = async (req, res) => {
    let booking;
    let checkoutSession;
    let reservedSeats = false;

    try {
        const { userId } = req.auth();
        const { showId, selectedSeats } = req.body;
        const { origin } = req.headers;

        if (!showId || !Array.isArray(selectedSeats) || selectedSeats.length < 1 || selectedSeats.length > 5) {
            return res.status(400).json({ success: false, message: "Select between 1 and 5 seats" });
        }
        if (!mongoose.isValidObjectId(showId)) {
            return res.status(400).json({ success: false, message: "Invalid show ID" });
        }
        if (new Set(selectedSeats).size !== selectedSeats.length || selectedSeats.some((seat) => !/^[A-J][1-9]$/.test(seat))) {
            return res.status(400).json({ success: false, message: "One or more selected seats are invalid" });
        }
        if (!origin) {
            return res.status(400).json({ success: false, message: "Booking origin is missing" });
        }
        if (!process.env.STRIPE_SECRET_KEY) {
            return res.status(500).json({ success: false, message: "Stripe is not configured" });
        }

        const showData = await Show.findOne({
            _id: showId,
            showDateTime: { $gte: new Date() },
        }).populate('movie');
        if (!showData || !showData.movie) {
            return res.status(404).json({ success: false, message: "Show not found or has already started" });
        }

        booking = new Booking({
            user: userId,
            show: showId,
            amount: showData.showPrice * selectedSeats.length,
            bookedSeats: selectedSeats,
        });

        const unoccupiedSeats = Object.fromEntries(
            selectedSeats.map((seat) => [`occupiedSeats.${seat}`, { $exists: false }])
        );
        const reservations = Object.fromEntries(
            selectedSeats.map((seat) => [`occupiedSeats.${seat}`, booking._id.toString()])
        );
        const reservedShow = await Show.findOneAndUpdate(
            { _id: showId, showDateTime: { $gte: new Date() }, ...unoccupiedSeats },
            { $set: reservations },
            { new: true }
        );
        if (!reservedShow) {
            booking = null;
            return res.status(409).json({ success: false, message: "One or more selected seats are no longer available" });
        }

        reservedSeats = true;
        await booking.save();

        await inngest.send({
            name: "app/checkpayment",
            data: { bookingId: booking._id.toString() },
        });

        const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
        checkoutSession = await stripeInstance.checkout.sessions.create({
            success_url: `${origin}/loading/my-bookings`,
            cancel_url: `${origin}/my-bookings`,
            line_items: [{
                price_data: {
                    currency: 'usd',
                    product_data: { name: showData.movie.title },
                    unit_amount: Math.round(booking.amount * 100),
                },
                quantity: 1,
            }],
            mode: 'payment',
            metadata: { bookingId: booking._id.toString() },
            expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
        });

        booking.paymentLink = checkoutSession.url;
        await booking.save();

        return res.json({ success: true, url: checkoutSession.url });
    } catch (error) {
        console.error('Booking creation failed:', error);

        if (checkoutSession?.id) {
            try {
                const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
                await stripeInstance.checkout.sessions.expire(checkoutSession.id);
            } catch (expireError) {
                console.error('Could not expire checkout session:', expireError);
            }
        }

        if (booking) {
            try {
                await Booking.deleteOne({ _id: booking._id });
                if (reservedSeats) {
                    const ownedSeats = Object.fromEntries(
                        booking.bookedSeats.map((seat) => [`occupiedSeats.${seat}`, booking._id.toString()])
                    );
                    const seatsToRelease = Object.fromEntries(
                        booking.bookedSeats.map((seat) => [`occupiedSeats.${seat}`, ""])
                    );
                    await Show.updateOne(
                        { _id: booking.show, ...ownedSeats },
                        { $unset: seatsToRelease }
                    );
                }
            } catch (cleanupError) {
                console.error('Could not roll back failed booking:', cleanupError);
            }
        }

        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getOccupiedSeats = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.showId)) {
            return res.status(400).json({ success: false, message: "Invalid show ID" });
        }

        const showData = await Show.findById(req.params.showId);
        if (!showData) {
            return res.status(404).json({ success: false, message: "Show not found" });
        }

        return res.json({ success: true, occupiedSeats: Object.keys(showData.occupiedSeats) });
    } catch (error) {
        console.error('Could not load occupied seats:', error);
        return res.status(500).json({ success: false, message: error.message });
    }
};
