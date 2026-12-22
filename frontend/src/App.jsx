import { useEffect, useRef, useState } from 'react'
import './App.css'
import MonthPicker from './components/MonthPicker'
import Scene from './scene/Scene'
import {
  LAST_SLOT,
  SLOT,
  buildCalendarFile,
  describePlan,
  earliestSlot,
  firstAvailableDate,
  formatDay,
  formatTime,
  getSeason,
  toLocalDate
} from './lib/plan'

const noMessages = [
  'No 🙈',
  'Are you sure? 🥺',
  'Pretty please? 💐',
  'Maybe later'
]
const encouragements = [
  'You pick the when and what. I’ll bring the butterflies.',
  'I promise good food and excellent company.',
  'The excellent company is me, obviously.',
  'No pressure. Your invitation will be right here 💛'
]
const durationOptions = [
  { value: 60, label: '1 hour' },
  { value: 90, label: '1½ hours' },
  { value: 120, label: '2 hours' },
  { value: 180, label: '3 hours' }
]
const cuisineOptions = [
  'Italian',
  'Japanese',
  'Korean',
  'Vietnamese',
  'Mexican',
  'Mediterranean',
  'American',
  'French'
]
const budgetOptions = ['Budget-friendly', 'Moderate', 'Splurge']
const dietaryOptions = [
  'Vegetarian',
  'Vegan',
  'Gluten-free',
  'Dairy-free',
  'Nut allergy'
]
const nextStep = { day: 'time', time: 'food', food: 'plan' }
const previousStep = { day: 'invitation', time: 'day', food: 'time', plan: 'food' }

const STORAGE_KEY = 'date-with-me'
const emptyPlan = {
  step: 'invitation',
  date: '',
  minutes: 18 * 60 + 30,
  duration: 120,
  cuisine: '',
  budget: '',
  dietary: []
}

// Phones drop background tabs, so her answers survive a reload.
function loadPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    const stale =
      !saved?.date ||
      saved.date < firstAvailableDate() ||
      saved.minutes < earliestSlot(saved.date)
    return stale ? emptyPlan : { ...emptyPlan, ...saved }
  } catch {
    return emptyPlan
  }
}

function Choices({ legend, type = 'radio', options, selected, onChange }) {
  return (
    <fieldset className='choices'>
      <legend>{legend}</legend>
      <div>
        {options.map(({ value, label }) => (
          <label key={value}>
            <input
              type={type}
              name={legend}
              checked={selected.includes(value)}
              onChange={() => onChange(value)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const asOptions = (values) => values.map((value) => ({ value, label: value }))

function App() {
  const [plan, setPlan] = useState(loadPlan)
  const [noCount, setNoCount] = useState(0)
  const [editing, setEditing] = useState(false)
  const [celebrate, setCelebrate] = useState(0)
  const [notice, setNotice] = useState('')
  const headerRef = useRef(null)
  const panelRef = useRef(null)
  const titleRef = useRef(null)

  const { step, date, minutes, duration, cuisine, budget, dietary } = plan
  const season = getSeason((date ? toLocalDate(date) : new Date()).getMonth())
  const durationLabel = durationOptions.find((o) => o.value === duration).label
  const details = { ...plan, durationLabel }

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(plan))
    } catch {
      // Private browsing can refuse storage; the app works without it.
    }
  }, [plan])

  const change = (changes) => setPlan((current) => ({ ...current, ...changes }))

  function goTo(next) {
    change({ step: next })
    setNotice('')
    if (next === 'plan') {
      setEditing(false)
      setCelebrate((count) => count + 1)
    }
    // Screen readers should announce the new question.
    requestAnimationFrame(() => {
      panelRef.current.scrollTop = 0
      titleRef.current.focus({ preventScroll: true })
    })
  }

  function edit(target) {
    setEditing(true)
    goTo(target)
  }

  function sayYes() {
    setCelebrate((count) => count + 1)
    goTo('day')
  }

  function pickDay(day) {
    change({ date: day, minutes: Math.max(minutes, earliestSlot(day)) })
  }

  function toggleDietary(option) {
    change({
      dietary: dietary.includes(option)
        ? dietary.filter((item) => item !== option)
        : [...dietary, option]
    })
  }

  async function sendAnswer() {
    const text = describePlan(details)
    if (navigator.share) {
      try {
        await navigator.share({ text })
        setNotice(`Shared! See you ${formatDay(date)}.`)
        setCelebrate((count) => count + 1)
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setNotice('Copied! Paste it in a message to me.')
    } catch {
      setNotice('Take a screenshot of this and send it to me.')
    }
  }

  function addToCalendar() {
    const file = new Blob([buildCalendarFile(details)], { type: 'text/calendar' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'our-date.ics'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
  }

  const continueButton = (disabled, hint) => (
    <button
      type='button'
      className='button primary'
      disabled={disabled}
      onClick={() => goTo(editing ? 'plan' : nextStep[step])}
    >
      {disabled ? hint : editing ? 'Save change' : 'Continue'}
    </button>
  )

  const titles = {
    invitation: 'Will you go on a date with me?',
    day: 'Yay! Which day?',
    time: 'What time?',
    food: 'Let’s eat!',
    plan: 'It’s a date!'
  }

  return (
    <main className={`app ${season} on-${step}`}>
      <Scene
        season={season}
        minutes={minutes}
        together={step !== 'invitation'}
        celebrate={celebrate}
        headerRef={headerRef}
        panelRef={panelRef}
      />

      <header ref={headerRef}>
        {step !== 'invitation' && (
          <button
            type='button'
            className='icon-button back'
            aria-label={editing ? 'Back to our plan' : 'Back'}
            onClick={() => goTo(editing ? 'plan' : previousStep[step])}
          >
            ‹
          </button>
        )}
        <h1 ref={titleRef} tabIndex={-1}>
          {titles[step]}
        </h1>
        {step === 'invitation' && (
          <p aria-live='polite'>{encouragements[noCount]}</p>
        )}
      </header>

      <section ref={panelRef} className='panel' aria-label={titles[step]}>
        {step === 'invitation' && (
          <>
            <button
              type='button'
              className='button primary'
              style={{ minHeight: 56 + noCount * 14, fontSize: `${1.1 + noCount * 0.15}rem` }}
              onClick={sayYes}
            >
              Yes, let’s go 💕
            </button>
            <button
              type='button'
              className='button quiet'
              onClick={() => setNoCount(Math.min(noCount + 1, 3))}
            >
              {noMessages[noCount]}
            </button>
            <p className='hint'>Psst, tap the sky</p>
          </>
        )}

        {step === 'day' && (
          <>
            <MonthPicker value={date} min={firstAvailableDate()} onChange={pickDay} />
            {continueButton(!date, 'Pick a day')}
          </>
        )}

        {step === 'time' && (
          <>
            <label className='time'>
              <output>{formatTime(minutes)}</output>
              <input
                type='range'
                aria-label='Start time'
                aria-valuetext={formatTime(minutes)}
                min={earliestSlot(date)}
                max={LAST_SLOT}
                step={SLOT}
                value={minutes}
                onChange={(event) => change({ minutes: Number(event.target.value) })}
              />
            </label>
            <Choices
              legend='How long do I get you for?'
              options={durationOptions}
              selected={[duration]}
              onChange={(value) => change({ duration: value })}
            />
            {continueButton(false)}
          </>
        )}

        {step === 'food' && (
          <>
            <Choices
              legend='Cuisine'
              options={asOptions(cuisineOptions)}
              selected={[cuisine]}
              onChange={(value) => change({ cuisine: value })}
            />
            <Choices
              legend='Budget'
              options={asOptions(budgetOptions)}
              selected={[budget]}
              onChange={(value) => change({ budget: value })}
            />
            <Choices
              legend='Anything to avoid? (optional)'
              type='checkbox'
              options={asOptions(dietaryOptions)}
              selected={dietary}
              onChange={toggleDietary}
            />
            {continueButton(
              !cuisine || !budget,
              cuisine ? 'Pick a budget' : 'Pick a cuisine'
            )}
          </>
        )}

        {step === 'plan' && (
          <>
            <ul className='plan'>
              {[
                ['day', formatDay(date), 'day'],
                ['time', `${formatTime(minutes)}, for ${durationLabel}`, 'time'],
                [
                  'food',
                  [`${cuisine}, ${budget.toLowerCase()}`, ...dietary.map((item) => item.toLowerCase())].join(', '),
                  'food'
                ]
              ].map(([target, text, name]) => (
                <li key={target}>
                  <span>{text}</span>
                  <button
                    type='button'
                    aria-label={`Change ${name}`}
                    onClick={() => edit(target)}
                  >
                    Change
                  </button>
                </li>
              ))}
            </ul>
            {dietary.includes('Nut allergy') && (
              <p className='hint'>We’ll confirm the nut allergy with the restaurant.</p>
            )}
            <button type='button' className='button primary' onClick={sendAnswer}>
              Send my answer
            </button>
            <button type='button' className='button quiet' onClick={addToCalendar}>
              Add to calendar
            </button>
            <p className='hint' role='status'>
              {notice}
            </p>
          </>
        )}
      </section>
    </main>
  )
}

export default App
