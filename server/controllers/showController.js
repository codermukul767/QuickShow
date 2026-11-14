import axios from 'axios'
import Movie from '../models/Movie.js'
import Show from '../models/Show.js'
// import { inngest } from '../inngest/index.js'
import { inngest } from '../inngest/index.js'

const tmdbHeaders = () => ({
  Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
})

const fetchNowPlayingMovies = async () => {
  const { data } = await axios.get('https://api.themoviedb.org/3/movie/now_playing', {
    headers: tmdbHeaders(),
  })

  return data.results || []
}

const fetchMovieDetails = async (movieId, includeCredits = false) => {
  const requests = [
    axios.get(`https://api.themoviedb.org/3/movie/${movieId}`, {
      headers: tmdbHeaders(),
    }),
  ]

  if (includeCredits) {
    requests.push(axios.get(`https://api.themoviedb.org/3/movie/${movieId}/credits`, {
      headers: tmdbHeaders(),
    }))
  }

  const [detailsResponse, creditsResponse] = await Promise.all(requests)
  const movie = detailsResponse.data

  return {
    _id: String(movieId),
    title: movie.title || 'Untitled',
    overview: movie.overview || '',
    poster_path: movie.poster_path || '',
    backdrop_path: movie.backdrop_path || '',
    genres: movie.genres || [],
    casts: creditsResponse?.data.cast || [],
    release_date: movie.release_date || '',
    original_language: movie.original_language || '',
    tagline: movie.tagline || '',
    vote_average: movie.vote_average || 0,
    runtime: movie.runtime || 0,
  }
}

const getOrCreateMovie = async (movieId) => {
  const existingMovie = await Movie.findById(movieId)
  if (existingMovie) return existingMovie

  const details = await fetchMovieDetails(movieId, true)
  const { _id, ...movieFields } = details
  return Movie.findOneAndUpdate(
    { _id: String(movieId) },
    { $setOnInsert: movieFields },
    { new: true, upsert: true }
  )
}

const createFallbackDateTime = (movieId) => {
  const dateTime = {}
  const today = new Date()

  for (let offset = 1; offset <= 7; offset += 1) {
    const selectedDate = new Date(today)
    selectedDate.setDate(today.getDate() + offset)
    const dateKey = selectedDate.toISOString().split('T')[0]
    const times = [
      new Date(`${dateKey}T13:00:00`),
      new Date(`${dateKey}T16:30:00`),
      new Date(`${dateKey}T19:45:00`),
    ]

    dateTime[dateKey] = times.map((time, index) => ({
      time,
      showId: `${movieId}-${dateKey}-${index + 1}`,
    }))
  }

  return dateTime
}

export const getNowPlayingMovies = async (req, res) => {
  try {
    const movies = await fetchNowPlayingMovies()
    res.json({ success: true, movies })
  } catch (error) {
    console.error(error)
    res.json({ success: false, message: error.message })
  }
}

export const getUpcomingShowtimes = async (req, res) => {
  try {
    const shows = await Show.find({ showDateTime: { $gte: new Date() } })
      .populate('movie')
      .sort({ showDateTime: 1 })

    return res.json({
      success: true,
      shows: shows.filter((show) => show.movie),
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ success: false, message: error.message })
  }
}

export const getMovieTrailer = async (req, res) => {
  try {
    const { data } = await axios.get(`https://api.themoviedb.org/3/movie/${req.params.movieId}/videos`, {
      headers: tmdbHeaders(),
    })
    const youtubeVideos = (data.results || []).filter((video) => video.site === 'YouTube')
    const trailer = youtubeVideos.find((video) => video.type === 'Trailer' && video.official)
      || youtubeVideos.find((video) => video.type === 'Trailer')
      || youtubeVideos.find((video) => video.type === 'Teaser')

    if (!trailer) {
      return res.json({ success: false, message: 'No trailer is available for this movie.' })
    }

    return res.json({ success: true, trailerKey: trailer.key })
  } catch (error) {
    console.error(error)
    return res.status(error.response?.status || 500).json({ success: false, message: error.message })
  }
}

export const addShow = async (req, res) => {
  try {
    const { movieId, showPrice } = req.body
    const showInput = req.body.showInput || req.body.showsInput || []

    if (!movieId || !Array.isArray(showInput) || showInput.length === 0 || !Number.isFinite(Number(showPrice)) || Number(showPrice) <= 0) {
      return res.status(400).json({ success: false, message: 'Select a movie, future showtimes, and a valid price.' })
    }

    const showTimes = []
    for (const show of showInput) {
      if (!show || typeof show !== 'object') {
        return res.status(400).json({ success: false, message: 'Each showtime must include a date and time.' })
      }

      const times = Array.isArray(show.time) ? show.time : [show.time]
      for (const time of times) {
        const dateString = typeof show.date === 'string' ? show.date : ''
        const timeString = typeof time === 'string' ? time : ''
        const dateParts = dateString.split('-').map(Number)
        const timeParts = timeString.split(':').map(Number)
        const isValidDate = dateParts.length === 3 && dateParts.every(Number.isInteger) &&
          new Date(dateParts[0], dateParts[1] - 1, dateParts[2]).getFullYear() === dateParts[0] &&
          new Date(dateParts[0], dateParts[1] - 1, dateParts[2]).getMonth() === dateParts[1] - 1 &&
          new Date(dateParts[0], dateParts[1] - 1, dateParts[2]).getDate() === dateParts[2]
        const isValidTime = /^\d{2}:\d{2}$/.test(timeString) &&
          timeParts[0] >= 0 && timeParts[0] <= 23 && timeParts[1] >= 0 && timeParts[1] <= 59
        const showDateTime = new Date(`${dateString}T${timeString}`)
        if (!isValidDate || !isValidTime || Number.isNaN(showDateTime.getTime()) || showDateTime <= new Date()) {
          return res.status(400).json({ success: false, message: 'All showtimes must have a valid future date and time.' })
        }
        showTimes.push(showDateTime)
      }
    }

    if (showTimes.length === 0) {
      return res.status(400).json({ success: false, message: 'Add at least one showtime.' })
    }

    let movie = await Movie.findById(movieId)

    if (!movie) {
      movie = await getOrCreateMovie(movieId)
    }

    const showsToCreate = showTimes.map((showDateTime) => ({
      movie: movieId,
      showDateTime,
      showPrice: Number(showPrice),
      occupiedSeats: {},
    }))

    if (showsToCreate.length > 0) {
      await Show.insertMany(showsToCreate)
    }

    await inngest.send({
      name: 'app/show.added',
      data: { movieTitle: movie.title },
    })

    res.json({ success: true, message: 'Show Added successfully.' })
  } catch (error) {
    console.error(error)
    res.json({ success: false, message: error.message })
  }
}

export const getShows = async (req, res) => {
  try {
    const shows = await Show.find({ showDateTime: { $gte: new Date() } })
      .populate('movie')
      .sort({ showDateTime: 1 })

    if (shows.length > 0) {
      const uniqueMovies = new Map()

      shows.forEach((show) => {
        const movie = show.movie
        if (movie && !uniqueMovies.has(String(movie._id))) {
          uniqueMovies.set(String(movie._id), movie)
        }
      })

      return res.json({ success: true, shows: Array.from(uniqueMovies.values()) })
    }

    const fallbackMovies = await fetchNowPlayingMovies()
    const movies = await Promise.all(
      fallbackMovies.slice(0, 12).map((movie) => fetchMovieDetails(movie.id))
    )
    return res.json({ success: true, shows: movies })
  } catch (error) {
    console.error(error)
    res.json({ success: false, message: error.message })
  }
}

export const getShow = async (req, res) => {
  try {
    const { movieId } = req.params
    const shows = await Show.find({ movie: movieId, showDateTime: { $gte: new Date() } })

    const movie = await getOrCreateMovie(movieId)
    const dateTime = {}

    shows.forEach((show) => {
      const date = show.showDateTime.toISOString().split('T')[0]
      if (!dateTime[date]) {
        dateTime[date] = []
      }
      dateTime[date].push({ time: show.showDateTime, showId: show._id })
    })

    const hasDateTime = Object.keys(dateTime).length > 0
    res.json({ success: true, movie, dateTime: hasDateTime ? dateTime : createFallbackDateTime(movieId) })
  } catch (error) {
    console.error(error)
    res.json({ success: false, message: error.message })
  }
}
