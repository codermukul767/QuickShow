import React, { useCallback, useEffect, useState } from 'react'
import BlurCircle from '../components/BlurCircle'
import Loading from '../components/Loading'
import timeFormat from '../lib/timeFormat'
import { dateFormat } from '../lib/dateFormat'
import { useAppContext } from '../context/appContext'
import { Link } from 'react-router-dom'

const MyBookings = () => {
  const currency = import.meta.env.VITE_CURRENCY
  const { axios, getToken, user, image_base_url } = useAppContext()

  const [bookings, setBookings] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const getMyBookings = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/user/bookings', {
        headers: { Authorization: 'Bearer ' + (await getToken()) },
      })
      if (data.success) {
        setBookings(data.bookings)
      } else {
        setLoadError(data.message || 'Could not load your bookings.')
      }
    } catch (error) {
      console.error(error)
      setLoadError(error.response?.data?.message || error.message || 'Could not load your bookings.')
    } finally {
      setIsLoading(false)
    }
  }, [axios, getToken])

  useEffect(() => {
    if (user) {
      getMyBookings()
    } else {
      setIsLoading(false)
    }
  }, [getMyBookings, user])

  return !isLoading ? (
    <div className='relative px-6 md:px-16 lg:px-40 pt-30 md:pt-40 min-h-[80vh]'>
      <BlurCircle top='100px' left='100px' />
      <div>
        <BlurCircle bottom='0px' left='600px' />
      </div>
      <h1 className='text-lg font-semibold mb-4'>My Bookings</h1>

      {!user ? (
        <p className='text-gray-400'>Sign in to view your bookings.</p>
      ) : loadError ? (
        <p role='alert' className='text-red-300'>{loadError}</p>
      ) : bookings.length === 0 ? (
        <p className='text-gray-400'>You don't have any bookings yet.</p>
      ) : bookings.map((item) => (
        <div key={item._id} className='flex flex-col md:flex-row justify-between bg-primary/8 border-primary/20 rounded-lg mt-4 p-2 max-w-3xl'>
          <div className='flex flex-col md:flex-row'>
            {item.show?.movie?.poster_path && (
              <img src={image_base_url + item.show.movie.poster_path} alt='' className='md:max-w-45 aspect-video h-auto object-bottom rounded' />
            )}
            <div className='flex flex-col p-4'>
              <p className='text-lg font-semibold'>{item.show?.movie?.title || 'Show details unavailable'}</p>
              {item.show?.movie?.runtime > 0 && <p className='text-gray-400 text-sm'>{timeFormat(item.show.movie.runtime)}</p>}
              {item.show?.showDateTime && <p className='text-gray-400 text-sm mt-auto'>{dateFormat(item.show.showDateTime)}</p>}
            </div>
          </div>

          <div className='flex flex-col md:items-end md:text-right justify-between p-4'>
            <div className='flex items-center gap-4'>
              <p className='text-2xl font-semibold mb-3'>{currency}{item.amount}</p>
              {!item.isPaid && item.paymentLink && <Link to={item.paymentLink} className='bg-primary px-4 py-1.5 mb-3 text-sm rounded-full font-medium cursor-pointer '>Pay Now</Link>}
            </div>
            <div className='text-sm'>
              <p><span className='text-gray-400'>Total Tickets:</span>{item.bookedSeats?.length || 0}</p>
              <p><span className='text-gray-400'>Seat Number:</span>{item.bookedSeats?.join(', ') || 'Unavailable'}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  ) : <Loading />
}

export default MyBookings
