import React, { useCallback, useEffect, useState } from 'react'
import Loading from '../../components/Loading'
import Title from '../../components/admin/Title'
import { dateFormat } from '../../lib/dateFormat'
import { useAppContext } from '../../context/appContext'
import toast from 'react-hot-toast'

const ListBookings = () => {
  const currency = import.meta.env.VITE_CURRENCY
  const { axios, getToken, user } = useAppContext()

  const [bookings, setBookings] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const getAllBookings = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/admin/all-bookings', {
        headers: { Authorization: 'Bearer ' + (await getToken()) },
      })
      if (data.success) {
        setBookings(data.bookings)
      } else {
        const message = data.message || 'Could not load bookings.'
        setLoadError(message)
        toast.error(message)
      }
    } catch (error) {
      console.error(error)
      const message = error.response?.data?.message || error.message || 'Could not load bookings.'
      setLoadError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [axios, getToken])

  useEffect(() => {
    if (user) {
      getAllBookings()
    }
  }, [getAllBookings, user])

  return !isLoading ? (
    <>
      <Title text1='List' text2='Bookings' />
      <div className='max-w-4xl mt-6 overflow-x-auto'>
        <table className='w-full border-collapse rounded-md overflow-hidden text-nowrap'>
          <thead>
            <tr className='bg-primary/20 text-left text-white'>
              <th className='p-2 font-medium pl-5'>User Name</th>
              <th className='p-2 font-medium'>Movie Name</th>
              <th className='p-2 font-medium'>Show Time</th>
              <th className='p-2 font-medium'>Seats</th>
              <th className='p-2 font-medium'>Amount</th>
            </tr>
          </thead>
          <tbody className='text-sm font-light'>
            {loadError ? (
              <tr><td className='p-5 text-red-300' colSpan='5' role='alert'>{loadError}</td></tr>
            ) : bookings.length === 0 ? (
              <tr><td className='p-5 text-gray-400' colSpan='5'>No bookings have been made yet.</td></tr>
            ) : bookings.map((item) => (
              <tr key={item._id} className='border-b border-primary/20 bg-primary/5 even:bg-primary/10'>
                <td className='p-2 min-w-45 pl-5'>{item.user?.name || 'User unavailable'}</td>
                <td className='p-2'>{item.show?.movie?.title || 'Movie unavailable'}</td>
                <td className='p-2'>{item.show?.showDateTime ? dateFormat(item.show.showDateTime) : 'Show unavailable'}</td>
                <td className='p-2'>{item.bookedSeats?.join(', ') || 'No seats listed'}</td>
                <td className='p-2'>{currency} {item.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  ) : <Loading />
}

export default ListBookings
