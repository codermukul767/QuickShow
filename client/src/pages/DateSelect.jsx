import React, { useEffect, useState } from 'react'
import BlurCircle from '../components/BlurCircle'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const DateSelect = ({ dateTime = {}, id }) => {
  const navigate = useNavigate()
  const [selected, setSelected] = useState(null)
  const [page, setPage] = useState(0)
  const dates = Object.keys(dateTime).sort()
  const pageSize = 7
  const pageCount = Math.ceil(dates.length / pageSize)
  const visibleDates = dates.slice(page * pageSize, (page + 1) * pageSize)

  useEffect(() => {
    setSelected(null)
    setPage(0)
  }, [id])

  useEffect(() => {
    if (!dates.length) {
      setSelected(null)
      return
    }

    if (!selected || !dates.includes(selected)) {
      setSelected(dates[0])
    }
  }, [dates, selected])

  const onBookHandler = () => {
    if (!selected || !dateTime[selected]?.length) {
      return toast('Please select a date with available showtimes')
    }
    navigate(`/movies/${id}/${selected}`)
    scrollTo(0, 0)
  }

  return (
    <div id='dateSelect' className='pt-30'>
      <div className='relative flex flex-col gap-8 rounded-lg border border-primary/20 bg-primary/10 p-6 md:flex-row md:items-center md:justify-between md:p-8'>
        <BlurCircle top='-100px' left='-100px' />
        <BlurCircle top='100px' right='-100px' />
        <div className='min-w-0'>
          <p className='text-lg font-semibold'>Choose Date</p>
          <div className='mt-5 flex items-center gap-3'>
            {dates.length > 0 ? (
              <>
                <button
                  type='button'
                  aria-label='Previous dates'
                  disabled={page === 0}
                  onClick={() => setPage((current) => Math.max(current - 1, 0))}
                  className='shrink-0 rounded-full border border-primary/40 p-2 transition hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-40'
                >
                  <ChevronLeftIcon className='h-5 w-5' />
                </button>
                <div className='grid flex-1 grid-cols-3 gap-3 sm:flex sm:flex-wrap'>
                  {visibleDates.map((date) => {
                    const dateValue = new Date(`${date}T00:00:00`)
                    const isSelected = selected === date
                    return (
                      <button
                        type='button'
                        key={date}
                        aria-pressed={isSelected}
                        onClick={() => setSelected(date)}
                        className={`flex h-[76px] min-w-[68px] flex-col items-center justify-center rounded-lg border transition ${
                          isSelected
                            ? 'border-primary bg-primary text-white'
                            : 'border-primary/40 bg-black/10 hover:border-primary hover:bg-primary/15'
                        }`}
                      >
                        <span className='text-xs uppercase opacity-80'>
                          {dateValue.toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                        <span className='text-xl font-semibold leading-6'>{dateValue.getDate()}</span>
                        <span className='text-xs opacity-80'>
                          {dateValue.toLocaleDateString('en-US', { month: 'short' })}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <button
                  type='button'
                  aria-label='Next dates'
                  disabled={page >= pageCount - 1}
                  onClick={() => setPage((current) => Math.min(current + 1, pageCount - 1))}
                  className='shrink-0 rounded-full border border-primary/40 p-2 transition hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-40'
                >
                  <ChevronRightIcon className='h-5 w-5' />
                </button>
              </>
            ) : (
              <p className='max-w-sm text-sm leading-relaxed text-gray-400'>
                No future showtimes have been scheduled for this movie yet.
              </p>
            )}
          </div>
        </div>
        <button
          type='button'
          onClick={onBookHandler}
          disabled={!selected || !dateTime[selected]?.length}
          className='shrink-0 rounded-md bg-primary px-8 py-3 text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50'
        >
          Book Now
        </button>
      </div>
    </div>
  )
}

export default DateSelect
