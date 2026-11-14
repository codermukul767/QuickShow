import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { assets } from '../assets/assets'
import Loading from '../components/Loading'
import { ArrowRightIcon, ClockIcon } from 'lucide-react'
import isoTimeFormat from '../lib/isoTimeFormat'
import BlurCircle from '../components/BlurCircle'
import toast from 'react-hot-toast'
import { useAppContext } from '../context/appContext'

const SeatLayout = () => {
  const groupRows = [['A', 'B'], ['C', 'D'], ['E', 'F'], ['G', 'H'], ['I', 'J']]

  const { id, date } = useParams()
  const navigate = useNavigate()
  const [selectedSeats, setSelectedSeats] = useState([])
  const [selectedTime, setSelectedTime] = useState(null)
  const [show, setShow] = useState(null)
  const [occupiedSeats, setOccupiedSeats] = useState([])
  const [loadError, setLoadError] = useState('')

  const { axios, getToken, user } = useAppContext()

  const getShow = useCallback(async () => {
    setShow(null)
    setLoadError('')
    try {
      const { data } = await axios.get(`/api/show/${id}`)
      if (data.success) {
        setShow(data)
      } else {
        setLoadError(data.message || 'Could not load this movie show.')
      }
    } catch (error) {
      setLoadError(error.response?.data?.message || error.message)
    }
  }, [axios, id])

  const handleSeatClick = (seatId) => {
    if (!selectedTime) {
      return toast('Please select time first')
    }
    if (!selectedSeats.includes(seatId) && selectedSeats.length > 4) {
      return toast('You can only select 5 seats')
    }
    if (occupiedSeats.includes(seatId)) {
      return toast('This seat is already booked')
    }
    setSelectedSeats((prev) => (prev.includes(seatId) ? prev.filter((seat) => seat !== seatId) : [...prev, seatId]))
  }

  const renderSeats = (row, count = 9) => (
    <div key={row} className='flex gap-2 mt-2'>
      <div className='flex flex-wrap items-center justify-center gap-2'>
        {Array.from({ length: count }, (_, i) => {
          const seatId = `${row}${i + 1}`
          return (
            <button key={seatId} onClick={() => handleSeatClick(seatId)} className={`h-8 w-8 rounded border border-primary/60 cursor-pointer ${selectedSeats.includes(seatId) && 'bg-primary text-white'} ${occupiedSeats.includes(seatId) && 'opacity-50'}`}>
              {seatId}
            </button>
          )
        })}
      </div>
    </div>
  )

  const getOccupiedSeats = useCallback(async () => {
    try {
      const { data } = await axios.get(`/api/booking/seats/${selectedTime.showId}`)
      if (data.success) {
        setOccupiedSeats(data.occupiedSeats)
      } else {
        setOccupiedSeats([])
        if (selectedTime.showId && !String(selectedTime.showId).startsWith('demo-')) {
          toast.error(data.message)
        }
      }
    } catch (error) {
      setOccupiedSeats([])
      if (error.response?.status !== 404 && !String(selectedTime.showId).startsWith('demo-')) {
        toast.error(error.response?.data?.message || error.message)
      }
    }
  }, [axios, selectedTime])

  const bookTickets = async () => {
    try {
      if (!user) return toast.error('Please login to proceed')

      if (!selectedTime || !selectedSeats.length) return toast.error('Please select a time and seats')

      const { data } = await axios.post('/api/booking/create', { showId: selectedTime.showId, selectedSeats }, {
        headers: { Authorization: 'Bearer ' + (await getToken()) },
      })

      if (data.success) {
        window.location.href = data.url
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    }
  }

  useEffect(() => {
    getShow()
  }, [getShow])

  const dateShowtimes = show?.dateTime?.[date] || []

  useEffect(() => {
    if (selectedTime) {
      getOccupiedSeats()
    }
  }, [getOccupiedSeats, selectedTime])

  if (show && dateShowtimes.length === 0) {
    return (
      <div className='flex min-h-[80vh] flex-col items-center justify-center px-6 text-center'>
        <h1 className='text-2xl font-semibold'>No showtimes available</h1>
        <p className='mt-3 text-gray-400'>This movie has no scheduled showtimes for the selected date.</p>
        <button onClick={() => navigate(`/movies/${id}`)} className='mt-6 rounded-md bg-primary px-6 py-3 text-sm font-medium hover:bg-primary-dull'>
          Choose another date
        </button>
      </div>
    )
  }

  return show ? (
    <div className='flex flex-col md:flex-row px-6 md:px-16 lg:px-40 py-30 md:pt-50'>
      <div className='w-60 bg-primary/10 border border-primary/20 rounded-lg py-10 h-max md:sticky md:top-30'>
        <p className='text-lg font-semibold px-6'>Available Timings</p>
        <div className='mt-5 space-y-1'>
          {dateShowtimes.map((item) => (
            <button type='button' key={item.showId} onClick={() => { setSelectedTime(item); setSelectedSeats([]); setOccupiedSeats([]) }} className={`flex items-center gap-2 px-6 py-2 w-max rounded-r-md cursor-pointer transition ${selectedTime?.showId === item.showId ? 'bg-primary text-white' : 'hover:bg-primary/20'}`}>
              <ClockIcon className='w-4 h-4' />
              <p className='text-sm'>{isoTimeFormat(item.time)}</p>
            </button>
          ))}
        </div>
      </div>

      <div className='relative flex-1 flex flex-col items-center max-md:mt-16'>
        <BlurCircle top='-100px' left='-100px' />
        <BlurCircle bottom='0' right='0' />
        <h1 className='text-2xl font-semibold mb-4'>Select your seat</h1>
        <img src={assets.screenImage} alt='screen' />
        <p className='text-gray-400 text-sm mb-6'>SCREEN SIDE</p>

        <div className='flex flex-col items-center mt-10 text-xs text-gray-300'>
          <div className='grid grid-cols-2 md:grid-cols-1 gap-8 md:gap-2 mb-6'>
            {groupRows[0].map((row) => renderSeats(row))}
          </div>
          <div className='grid grid-cols-2 gap-11'>
            {groupRows.slice(1).map((group, idx) => (
              <div key={idx}>
                {group.map((row) => renderSeats(row))}
              </div>
            ))}
          </div>
        </div>

        <div className='flex items-center justify-between w-full max-w-md mt-10'>
          <div className='text-sm text-gray-300'>
            <span className='font-medium'>Selected Seats:</span> {selectedSeats.join(', ') || 'None'}
          </div>
          <button onClick={bookTickets} className='flex items-center gap-2 bg-primary px-5 py-2.5 rounded-md text-sm font-medium cursor-pointer'>
            Book Now <ArrowRightIcon className='w-4 h-4' />
          </button>
        </div>
      </div>
    </div>
  ) : loadError ? (
    <div className='flex min-h-[80vh] flex-col items-center justify-center px-6 text-center'>
      <p className='text-gray-300'>{loadError}</p>
      <button onClick={() => navigate(`/movies/${id}`)} className='mt-6 rounded-md bg-primary px-6 py-3 text-sm font-medium hover:bg-primary-dull'>
        Back to Movie
      </button>
    </div>
  ) : <Loading />
}

export default SeatLayout
