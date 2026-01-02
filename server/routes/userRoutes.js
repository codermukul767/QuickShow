import express from "express";
import { getFavorites, getUserBookings, updateFavorite } from "../controllers/userController";

const userRouter = express.Router();

userRouter.get('/bookings', getUserBookings)
userRouter.post('/bookings', updateFavorite)
userRouter.get('/bookings', getFavorites)

export default userRouter;   