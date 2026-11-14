import React, { useCallback, useEffect, useState } from 'react'
import Loading from '../../components/Loading'
import Title from '../../components/admin/Title'
import { dateFormat } from '../../lib/dateFormat'
import { useAppContext } from '../../context/appContext'
import toast from 'react-hot-toast'

const ListShows = () => {
  const currency = import.meta.env.VITE_CURRENCY
  const { axios, getToken, user } = useAppContext()

  const [shows, setShows] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const getAllShows = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/admin/all-shows', {
        headers: { Authorization: 'Bearer ' + (await getToken()) },
      })
      if (data.success) {
        setShows(data.shows)
      } else {
        const message = data.message || 'Could not load shows.'
        setLoadError(message)
        toast.error(message)
      }
    } catch (error) {
      console.error(error)
      const message = error.response?.data?.message || error.message || 'Could not load shows.'
      setLoadError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [axios, getToken])

  useEffect(() => {
    if (user) {
      getAllShows()
    }
  }, [getAllShows, user])

  return !loading ? (
    <>
      <Title text1='List' text2='Shows' />
      <div className='max-w-4xl mt-6 overflow-x-auto'>
        <table className='w-full border-collapse rounded-md overflow-hidden text-nowrap'>
          <thead>
            <tr className='bg-primary/20 text-left text-white'>
              <th className='p-2 font-medium pl-5'>Movie Name</th>
              <th className='p-2 font-medium'>Show Time</th>
              <th className='p-2 font-medium'>Total Bookings</th>
              <th className='p-2 font-medium'>Revenue</th>
            </tr>
          </thead>
          <tbody className='text-sm font-light'>
            {loadError ? (
              <tr><td className='p-5 text-red-300' colSpan='4' role='alert'>{loadError}</td></tr>
            ) : shows.length === 0 ? (
              <tr><td className='p-5 text-gray-400' colSpan='4'>No upcoming shows have been scheduled.</td></tr>
            ) : shows.map((show) => (
              <tr key={show._id} className='border-b border-primary/10 bg-primary/5 even:bg-primary/10'>
                <td className='p-2 min-w-45 pl-5'>{show.movie?.title || 'Movie unavailable'}</td>
                <td className='p-2'>{dateFormat(show.showDateTime)}</td>
                <td className='p-2'>{show.totalBookings}</td>
                <td className='p-2'>{currency} {show.totalRevenue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  ) : <Loading />
}

export default ListShows
