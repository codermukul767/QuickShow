// import Booking from "../models/Booking.js";
// import Show from "../models/Show.js";
// import User from "../models/User.js";

// //API to check if user is admin
// export const isAdmin = async (req, res) =>{
//     try {
//         const { userId } = req.auth();
//         res.json({success: true, isAdmin: true})
//     } catch (error) {
//         res.json({success: false, message: "Not authorized"})
//     }
// }

// //API to get dashboard data
// export const getDashboardData = async (req, res) =>{
//     try {
//         const bookings = await Booking.find({isPaid: true});
//         const activeShows = await Show.find({showDateTime: {$gte: new Date()}}).populate('movie');

//         const totalUser = await User.countDocuments();

//         const dashboardData = {
//               totalBookings: bookings.length,
//               totalRevenue: bookings.reduce((acc, booking)=> acc + booking.amount, 0),
//               activeShows,
//               totalUser
//         }

//         res.json({success: true, dashboardData})
//     } catch (error) {
//         console.error(error);
//         res.json({success: false, message: error.message})
//     }
// }

// //API to get all shows
// export const getAllShows = async (req, res) =>{
//     try {
//         const shows = await Show.find({showDateTime: { $gte: new Date()}})
//             .populate('movie')
//             .sort({ showDateTime: 1 })
//         res.json({success: true, shows})
//     } catch (error) {
//         console.error(error);
//         res.json({success: false, message: error.message})
//     }
// }


// //API to get all bookings
// export const getAllBookings = async (req, res) =>{
//     try {
//        const bookings = await Booking.find({}).populate('user').populate({
//         path: "show",
//         populate: {path: "movie"}
//        }).sort({ createdAt: -1})
//        res.json({success: true, bookings })
//     } catch (error) {
//         console.error(error);
//         res.json({success: false, message: error.message})
//     }
// }


import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import User from "../models/User.js";
import { clerkClient } from "@clerk/express";

// API to check if user is admin
export const isAdmin = async (req, res) => {
    try {
        const { userId } = req.auth();

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Not authorized"
            });
        }

        return res.json({
            success: true,
            isAdmin: true
        });

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Not authorized"
        });
    }
};

// API to get dashboard data
export const getDashboardData = async (req, res) => {
    try {
        const bookings = await Booking.find({ isPaid: true });

        const activeShows = await Show.find({
            showDateTime: { $gte: new Date() }
        }).populate('movie');

        const totalUser = await User.countDocuments();

        const dashboardData = {
            totalBookings: bookings.length,
            totalRevenue: bookings.reduce(
                (acc, booking) => acc + booking.amount, 0
            ),
            activeShows,
            totalUser
        };

        res.json({
            success: true,
            dashboardData
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// API to get all users from MongoDB
export const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({}).sort({ name: 1 });

        res.json({
            success: true,
            users,
            totalUsers: users.length
        });

    } catch (error) {
        console.error("Get all users error:", error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// API to import existing Clerk users into MongoDB
export const syncUsersFromClerk = async (req, res) => {
    try {
        let offset = 0;
        const limit = 100;
        let totalSynced = 0;

        while (true) {
            const { data } = await clerkClient.users.getUserList({
                limit,
                offset
            });

            if (!data || data.length === 0) break;

            const operations = data
                .map(user => {
                    const email =
                        user.primaryEmailAddress?.emailAddress ||
                        user.emailAddresses?.[0]?.emailAddress;

                    if (!email) return null;

                    return {
                        updateOne: {
                            filter: { _id: user.id },
                            update: {
                                $set: {
                                    name: [
                                        user.firstName,
                                        user.lastName
                                    ].filter(Boolean).join(' ') || email,
                                    email,
                                    image: user.imageUrl || ''
                                }
                            },
                            upsert: true
                        }
                    };
                })
                .filter(Boolean);

            if (operations.length > 0) {
                await User.bulkWrite(operations);
                totalSynced += operations.length;
            }

            if (data.length < limit) break;

            offset += limit;
        }

        res.json({
            success: true,
            message: "Clerk users synchronized successfully",
            totalSynced
        });

    } catch (error) {
        console.error("Clerk user synchronization error:", error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// API to get all shows
export const getAllShows = async (req, res) => {
    try {
        const shows = await Show.find({
            showDateTime: { $gte: new Date() }
        })
            .populate('movie')
            .sort({ showDateTime: 1 });

        const bookingStats = await Booking.aggregate([
            {
                $match: {
                    show: { $in: shows.map((show) => String(show._id)) },
                    isPaid: true
                }
            },
            {
                $group: {
                    _id: "$show",
                    totalBookings: { $sum: 1 },
                    totalRevenue: { $sum: "$amount" }
                }
            }
        ]);
        const statsByShow = new Map(
            bookingStats.map((stats) => [stats._id, stats])
        );
        const showsWithBookingStats = shows.map((show) => {
            const stats = statsByShow.get(String(show._id));
            return {
                ...show.toObject(),
                totalBookings: stats?.totalBookings || 0,
                totalRevenue: stats?.totalRevenue || 0
            };
        });

        res.json({
            success: true,
            shows: showsWithBookingStats
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// API to get all bookings
export const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({})
            .populate('user')
            .populate({
                path: "show",
                populate: { path: "movie" }
            })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            bookings
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
