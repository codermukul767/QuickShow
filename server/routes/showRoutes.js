import express from "express";

import { protectAdmin } from "../middleware/auth.js";
import { addShow, getMovieTrailer, getNowPlayingMovies, getShow, getShows, getUpcomingShowtimes } from "../controllers/showController.js";

const showRouter = express.Router();

showRouter.get('/now-playing', getNowPlayingMovies);
showRouter.get('/schedule', getUpcomingShowtimes);
showRouter.get('/:movieId/trailer', getMovieTrailer);
showRouter.post('/add',protectAdmin, addShow);
showRouter.get("/all", getShows);
showRouter.get("/:movieId", getShow);

export default showRouter;