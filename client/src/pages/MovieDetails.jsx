import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Heart, PlayCircleIcon, StarIcon, XIcon } from 'lucide-react'
import timeFormat from '../lib/timeFormat'
import DateSelect from './DateSelect'
import MovieCard from '../components/MovieCard'
import Loading from '../components/Loading'
import BlurCircle from '../components/BlurCircle'
import { useAppContext } from '../context/appContext'
import toast from 'react-hot-toast'

const MovieDetails = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const [show, setShow] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [trailerKey, setTrailerKey] = useState(null)
  const [isLoadingTrailer, setIsLoadingTrailer] = useState(false)
  const { shows, axios, getToken, user, fetchFavoriteMovies, favoriteMovies, image_base_url } = useAppContext()

  const getShow = useCallback(async () => {
    setShow(null)
    setLoadError('')
    try {
      const { data } = await axios.get(`/api/show/${id}`)
      if (data.success) {
        setShow(data)
      } else {
        setLoadError(data.message || 'Could not load this movie.')
      }
    } catch (error) {
      setLoadError(error.response?.data?.message || error.message)
    }
  }, [axios, id])

  const handleFavorite = async () => {
    try {
      if (!user) return toast.error('Please login to proceed')

      const { data } = await axios.post('/api/user/update-favorite', { movieId: id }, {
        headers: { Authorization: 'Bearer ' + (await getToken()) },
      })

      if (data.success) {
        await fetchFavoriteMovies()
        toast.success(data.message)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    }
  }

  const handleWatchTrailer = async () => {
    try {
      setIsLoadingTrailer(true)
      const { data } = await axios.get(`/api/show/${id}/trailer`)
      if (data.success) {
        setTrailerKey(data.trailerKey)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setIsLoadingTrailer(false)
    }
  }

  useEffect(() => {
    getShow()
  }, [getShow])

  if (!show && loadError) {
    return (
      <div className='flex min-h-[80vh] flex-col items-center justify-center px-6 text-center'>
        <p className='text-gray-300'>{loadError}</p>
        <button onClick={() => navigate('/movies')} className='mt-6 rounded-md bg-primary px-6 py-3 text-sm font-medium hover:bg-primary-dull'>
          Browse Movies
        </button>
      </div>
    )
  }

  return show ? (
    <div className='px-6 md:px-16 lg:px-40 pt-30 md:pt-50'>
      <div className='flex flex-col md:flex-row gap-8 max-w-6xl mx-auto'>
        <img src={image_base_url + show.movie.poster_path} alt='' className='max-md:mx-auto rounded-xl h-104 max-w-70 object-cover' />
        <div className='relative flex flex-col gap-3'>
          <BlurCircle top='-100px' left='-100px' />
          <p className='text-primary'>ENGLISH</p>
          <h1 className='text-4xl font-semibold max-w-96 text-balance'>{show.movie.title}</h1>
          <div className='flex items-center gap-2 text-gray-300'>
            <StarIcon className='w-5 h-5 text-primary fill-primary' />
            {show.movie.vote_average.toFixed(1)} User Rating
          </div>
          <p className='text-gray-400 mt-2 text-sm leading-tight max-w-xl'>{show.movie.overview}</p>

          <p>
            {timeFormat(show.movie.runtime)} • {show.movie.genres.map((genre) => genre.name).join(', ')} • {show.movie.release_date.split('-')[0]}
          </p>

          <div className='flex items-center flex-wrap gap-4 mt-4'>
            <button onClick={handleWatchTrailer} disabled={isLoadingTrailer} className='flex items-center gap-2 px-7 py-3 text-sm bg-gray-800 hover:bg-gray-900 transition rounded-md font-medium cursor-pointer active:scale-95 disabled:opacity-60'>
              <PlayCircleIcon className='w-5 h-5' />
              {isLoadingTrailer ? 'Loading Trailer...' : 'Watch Trailer'}
            </button>
            <a href='#dateSelect' className='px-10 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-md font-medium cursor-pointer active:scale-95'>Buy Tickets</a>
            <button onClick={handleFavorite} className='bg-gray-700 p-2.5 rounded-full transition cursor-pointer active:scale-95'>
              <Heart className={`w-5 h-5 ${favoriteMovies.find((movie) => movie._id === id) ? 'fill-primary text-primary' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      <p className='text-lg font-medium mt-20'>Your Favorite Cast</p>
      <div className='overflow-x-auto no-scrollbar mt-8 pb-4'>
        <div className='flex items-center gap-4 w-max px-4'>
          {show.movie.casts.slice(0, 12).map((cast, index) => (
            <div key={index} className='flex flex-col items-center text-center'>
              <img src={image_base_url + cast.profile_path} alt='' className='rounded-full h-20 md:h-20 aspect-square object-cover' />
              <p className='font-medium text-xs mt-3'>{cast.name}</p>
            </div>
          ))}
        </div>
      </div>

      <DateSelect dateTime={show.dateTime} id={id} />

      <p className='text-lg font-medium mt-20 mb-8'>You May Also Like</p>
      <div className='flex flex-wrap max-sm:justify-center gap-8'>
        {shows.slice(0, 4).map((movie, index) => (
          <MovieCard key={index} movie={movie} />
        ))}
      </div>

      <div className='flex justify-center mt-20'>
        <button onClick={() => { navigate('/movies'); scrollTo(0, 0) }} className='px-10 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-md font-medium cursor-pointer'>Show more</button>
      </div>
      {trailerKey && (
        <div className='fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4' onClick={() => setTrailerKey(null)}>
          <div className='relative w-full max-w-5xl' onClick={(event) => event.stopPropagation()}>
            <button onClick={() => setTrailerKey(null)} aria-label='Close trailer' className='absolute -top-12 right-0 rounded-full bg-gray-800 p-2 text-white'>
              <XIcon className='h-6 w-6' />
            </button>
            <div className='aspect-video w-full'>
              <iframe
                className='h-full w-full rounded-lg'
                src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1`}
                title={`${show.movie.title} trailer`}
                allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
                referrerPolicy='strict-origin-when-cross-origin'
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  ) : <Loading />
}

export default MovieDetails
