import { useState } from 'react'
import { formatDay, toDateString, toLocalDate } from '../lib/plan'

const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS_AHEAD = 6

function MonthPicker({ value, min, onChange }) {
  const first = toLocalDate(min)
  const [offset, setOffset] = useState(() => {
    if (!value) return 0
    const chosen = toLocalDate(value)
    return (
      (chosen.getFullYear() - first.getFullYear()) * 12 +
      chosen.getMonth() -
      first.getMonth()
    )
  })

  const month = new Date(first.getFullYear(), first.getMonth() + offset, 1)
  const dayCount = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate()

  return (
    <div className='month'>
      <div className='month-bar'>
        <button
          type='button'
          className='icon-button'
          aria-label='Previous month'
          disabled={offset === 0}
          onClick={() => setOffset(offset - 1)}
        >
          ‹
        </button>
        <strong aria-live='polite'>
          {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </strong>
        <button
          type='button'
          className='icon-button'
          aria-label='Next month'
          disabled={offset === MONTHS_AHEAD}
          onClick={() => setOffset(offset + 1)}
        >
          ›
        </button>
      </div>
      <div className='month-grid'>
        {weekdays.map((day) => (
          <span key={day} aria-hidden='true'>
            {day}
          </span>
        ))}
        {Array.from({ length: dayCount }, (_, index) => {
          const day = toDateString(
            new Date(month.getFullYear(), month.getMonth(), index + 1)
          )
          return (
            <button
              key={day}
              type='button'
              aria-label={formatDay(day)}
              aria-pressed={day === value}
              disabled={day < min}
              style={index === 0 ? { gridColumnStart: month.getDay() + 1 } : null}
              onClick={() => onChange(day)}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default MonthPicker
