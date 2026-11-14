import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BlurCircle from '../components/BlurCircle'
import Loading from '../components/Loading'
import { useAppContext } from '../context/appContext'

const Theaters = () => {
  const { axios, image_base_url } = useAppContext()
  const [shows, setShows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadSchedule = async () => {
      try {
        const { data } = await axios.get('/api/show/schedule')
        if (!data.success) throw new Error(data.message || 'Could not load theater showtimes.')
        if (active) setShows(data.shows)
      } catch (loadError) {
        if (active) setError(loadError.response?.data?.message || loadError.message || 'Could not load theater showtimes.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSchedule()
    return () => { active = false }
  }, [axios])

  if (loading) return <Loading />

  return (
    <main className='relative mx-auto min-h-[80vh] max-w-7xl overflow-hidden px-6 pb-24 pt-36 md:px-16 lg:px-24'>
      <BlurCircle top='100px' left='-80px' />
      <BlurCircle bottom='50px' right='-80px' />
      <h1 className='text-3xl font-bold'>Theaters</h1>
      <p className='mt-2 text-gray-400'>Browse scheduled screenings and choose a movie to book.</p>

      {error ? (
        <p role='alert' className='mt-10 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-200'>{error}</p>
      ) : shows.length === 0 ? (
        <p className='mt-10 rounded-lg border border-primary/20 bg-primary/10 p-6 text-gray-300'>
          No screenings are scheduled yet. Please check back soon.
        </p>
      ) : (
        <div className='mt-8 grid gap-5'>
          {shows.map((show) => {
            const movie = show.movie
            const showDate = new Date(show.showDateTime)
            return (
              <article key={show._id} className='flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center'>
                <img
                  src={movie?.poster_path ? `${image_base_url}${movie.poster_path}` : ''}
                  alt={movie?.title || 'Movie poster'}
                  className='h-36 w-24 rounded-lg bg-white/10 object-cover'
                />
                <div className='flex-1'>
                  <h2 className='text-xl font-semibold'>{movie?.title || 'Movie unavailable'}</h2>
                  <p className='mt-2 text-gray-300'>
                    {Number.isNaN(showDate.getTime())
                      ? 'Showtime unavailable'
                      : showDate.toLocaleString('en-US', {
                        weekday: 'long',
                        month: 'long',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                  </p>
                  {show.showPrice != null && <p className='mt-1 text-sm text-gray-400'>{import.meta.env.VITE_CURRENCY} {show.showPrice}</p>}
                </div>
                {movie?._id && (
                  <Link to={`/movies/${movie._id}`} onClick={() => scrollTo(0, 0)} className='rounded-md bg-primary px-6 py-3 text-center font-medium hover:bg-primary-dull'>
                    Movie details
                  </Link>
                )}
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}

export default Theaters
