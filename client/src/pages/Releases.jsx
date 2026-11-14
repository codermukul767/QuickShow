import React, { useEffect, useState } from 'react'
import BlurCircle from '../components/BlurCircle'
import Loading from '../components/Loading'
import MovieCard from '../components/MovieCard'
import { useAppContext } from '../context/appContext'

const Releases = () => {
  const { axios } = useAppContext()
  const [movies, setMovies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadReleases = async () => {
      try {
        const { data } = await axios.get('/api/show/now-playing')
        if (!data.success) throw new Error(data.message || 'Could not load movie releases.')
        const sortedMovies = [...data.movies].sort((a, b) => {
          const dateA = a.release_date ? new Date(a.release_date).getTime() : 0
          const dateB = b.release_date ? new Date(b.release_date).getTime() : 0
          return dateB - dateA
        })
        if (active) setMovies(sortedMovies)
      } catch (loadError) {
        if (active) setError(loadError.response?.data?.message || loadError.message || 'Could not load movie releases.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadReleases()
    return () => { active = false }
  }, [axios])

  if (loading) return <Loading />

  return (
    <main className='relative mx-auto min-h-[80vh] max-w-7xl overflow-hidden px-6 pb-24 pt-36 md:px-16 lg:px-24'>
      <BlurCircle top='100px' left='-80px' />
      <BlurCircle bottom='50px' right='-80px' />
      <h1 className='text-3xl font-bold'>Latest Releases</h1>
      <p className='mt-2 text-gray-400'>Currently showing movies, ordered by release date.</p>

      {error ? (
        <p role='alert' className='mt-10 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-200'>{error}</p>
      ) : movies.length === 0 ? (
        <p className='mt-10 rounded-lg border border-primary/20 bg-primary/10 p-6 text-gray-300'>No movie releases are available right now.</p>
      ) : (
        <div className='mt-8 flex flex-wrap gap-8 max-sm:justify-center'>
          {movies.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
        </div>
      )}
    </main>
  )
}

export default Releases
