import React, { useCallback, useEffect, useState } from 'react'
import Loading from '../../components/Loading'
import Title from '../../components/admin/Title'
import { CheckIcon, StarIcon } from 'lucide-react'
import { kConverter } from '../../lib/kConverter'
import { useAppContext } from '../../context/appContext'
import toast from 'react-hot-toast'

const AddShows = () => {
  const { axios, getToken, user, image_base_url } = useAppContext()

  const currency = import.meta.env.VITE_CURRENCY
  const [nowPlayingMovies, setNowPlayingMovies] = useState([])
  const [selectedMovie, setSelectedMovie] = useState(null)
  const [dateTimeSelection, setDateTimeSelection] = useState({})
  const [dateTimeInput, setDateTimeInput] = useState('')
  const [showPrice, setShowPrice] = useState('')
  const [addingShow, setAddingShow] = useState(false)
  const [isLoadingMovies, setIsLoadingMovies] = useState(true)

  const fetchNowPlayingMovies = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/show/now-playing', {
        headers: { Authorization: 'Bearer ' + (await getToken()) },
      })
      if (data.success) {
        setNowPlayingMovies(data.movies)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.error(error)
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setIsLoadingMovies(false)
    }
  }, [axios, getToken])

  const handleDateTimeAdd = () => {
    if (!dateTimeInput) return
    const [date, time] = dateTimeInput.split('T')
    if (!date || !time) return
    if (new Date(dateTimeInput) <= new Date()) {
      return toast('Showtime must be in the future')
    }

    setDateTimeSelection((prev) => {
      const times = prev[date] || []
      if (!times.includes(time)) {
        return { ...prev, [date]: [...times, time] }
      }
      return prev
    })
  }

  const handleRemoveTime = (date, time) => {
    setDateTimeSelection((prev) => {
      const filteredTimes = prev[date].filter((t) => t !== time)
      if (filteredTimes.length === 0) {
        const { [date]: _, ...rest } = prev
        return rest
      }
      return {
        ...prev,
        [date]: filteredTimes,
      }
    })
  }

  const handleSubmit = async () => {
    if (!selectedMovie || Object.keys(dateTimeSelection).length === 0 || !Number.isFinite(Number(showPrice)) || Number(showPrice) <= 0) {
      toast('Select a movie, at least one future showtime, and a valid price')
      return
    }

    try {
      setAddingShow(true)

      const showsInput = Object.entries(dateTimeSelection).map(([date, time]) => ({ date, time }))
      const payload = {
        movieId: selectedMovie,
        showsInput,
        showPrice: Number(showPrice),
      }

      const { data } = await axios.post('/api/show/add', payload, {
        headers: { Authorization: 'Bearer ' + (await getToken()) },
      })

      if (data.success) {
        toast.success(data.message)
        setSelectedMovie(null)
        setDateTimeSelection({})
        setShowPrice('')
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.error('Submission error:', error)
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setAddingShow(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchNowPlayingMovies()
    }
  }, [fetchNowPlayingMovies, user])

  if (isLoadingMovies) return <Loading />

  return nowPlayingMovies.length > 0 ? (
    <>
      <Title text1='Add' text2='Shows' />
      <p className='mt-10 text-lg font-medium'>Now Playing Movies</p>
      <div className='overflow-x-auto pb-4'>
        <div className='group flex flex-wrap gap-4 mt-4 w-max'>
          {nowPlayingMovies.map((movie) => (
            <div key={movie.id} className={`relative max-w-40 cursor-pointer group-hover:not-hover:opacity-40 hover:-translate-y-1 transition duration-300`} onClick={() => setSelectedMovie(movie.id)}>
              <div className='relative rounded-lg overflow-hidden'>
                <img src={image_base_url + movie.poster_path} alt='' className='w-full object-cover brightness-90' />
                <div className='text-sm flex items-center justify-between p-2 bg-black/70 w-full absolute bottom-0 left-0'>
                  <p className='flex items-center gap-1 text-gray-400'>
                    <StarIcon className='w-4 h-4 text-primary fill-primary' />
                    {movie.vote_average.toFixed(1)}
                  </p>
                  <p className='text-gray-300'>{kConverter(movie.vote_count)}Votes</p>
                </div>
              </div>
              {selectedMovie === movie.id && (
                <div className='absolute top-2 right-2 flex items-center justify-center bg-primary h-6 w-6 rounded'>
                  <CheckIcon className='w-4 h-4 text-white' strokeWidth={2.5} />
                </div>
              )}
              <p className='font-medium truncate'>{movie.title}</p>
              <p className='text-gray-400 text-sm'>{movie.release_date}</p>
            </div>
          ))}
        </div>
      </div>

      <div className='mt-8'>
        <label className='block text-sm font-medium mb-2'>Show Price</label>
        <div className='inline-flex items-center gap-2 border border-gray-600 px-3 py-2 rounded-md'>
          <p className='text-gray-400 text-sm'>{currency}</p>
          <input min={0} step='0.01' type='number' value={showPrice} onChange={(e) => setShowPrice(e.target.value)} placeholder='Enter show price' className='outline-none' />
        </div>
      </div>

      <div className='mt-8'>
        <label className='block text-sm font-medium mb-2'>Date & Time</label>
        <div className='flex flex-col gap-3'>
          <input type='datetime-local' value={dateTimeInput} onChange={(e) => setDateTimeInput(e.target.value)} className='border border-gray-600 bg-transparent px-3 py-2 rounded-md outline-none' />
          <button onClick={handleDateTimeAdd} className='bg-primary text-white px-4 py-2 rounded-md'>Add time</button>
        </div>
        <div className='mt-4 flex flex-wrap gap-2'>
          {Object.entries(dateTimeSelection).map(([date, times]) => (
            <div key={date} className='border border-primary/40 rounded-md p-2'>
              <p className='font-medium text-sm'>{date}</p>
              <div className='mt-2 flex flex-wrap gap-2'>
                {times.map((time) => (
                  <button key={time} onClick={() => handleRemoveTime(date, time)} className='bg-primary/10 px-2 py-1 rounded text-xs'>
                    {time}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button onClick={handleSubmit} disabled={addingShow} className='mt-8 bg-primary text-white px-5 py-2.5 rounded-md disabled:opacity-60'>
        {addingShow ? 'Adding Show...' : 'Add Show'}
      </button>
    </>
  ) : (
    <>
      <Title text1='Add' text2='Shows' />
      <p className='mt-10 text-gray-400'>No now-playing movies are available. Check the server and TMDB configuration.</p>
    </>
  )
}

export default AddShows
