export const FIRST_SLOT = 10 * 60
export const LAST_SLOT = 22 * 60
export const SLOT = 30

const pad = (n) => String(n).padStart(2, '0')

export const toDateString = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// 'YYYY-MM-DD' parses as UTC on its own, so build local dates explicitly.
export function toLocalDate(dateString, minutes = 0) {
  const [year, month, day] = dateString.split('-').map(Number)
  return new Date(year, month - 1, day, 0, minutes)
}

export function getSeason(month) {
  if (month >= 2 && month <= 4) return 'spring'
  if (month >= 5 && month <= 7) return 'summer'
  if (month >= 8 && month <= 10) return 'fall'
  return 'winter'
}

// Today only offers times at least an hour away.
export function earliestSlot(dateString, now = new Date()) {
  if (dateString !== toDateString(now)) return FIRST_SLOT
  const soon = now.getHours() * 60 + now.getMinutes() + 60
  return Math.max(FIRST_SLOT, Math.ceil(soon / SLOT) * SLOT)
}

export function firstAvailableDate(now = new Date()) {
  const today = toDateString(now)
  if (earliestSlot(today, now) <= LAST_SLOT) return today
  return toDateString(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  )
}

export const formatDay = (dateString) =>
  toLocalDate(dateString).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })

export const formatTime = (minutes) =>
  `${Math.floor(minutes / 60) % 12 || 12}:${pad(minutes % 60)} ${
    minutes % 1440 < 720 ? 'AM' : 'PM'
  }`

export function describePlan({ date, minutes, durationLabel, cuisine, budget, dietary }) {
  const lines = [
    'Yes, I’ll go on a date with you! 💕',
    `${formatDay(date)} at ${formatTime(minutes)}, for ${durationLabel}`,
    `Food: ${cuisine}, ${budget.toLowerCase()}`
  ]
  if (dietary.length) lines.push(`Dietary: ${dietary.join(', ')}`)
  return lines.join('\n')
}

const icsEscape = (text) =>
  text.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n')

// Times have no zone on purpose: 6:30 PM means 6:30 PM wherever the date is.
const icsLocal = (d) =>
  `${toDateString(d).replaceAll('-', '')}T${pad(d.getHours())}${pad(d.getMinutes())}00`

export function buildCalendarFile({ date, minutes, duration, cuisine, budget, dietary }) {
  const notes = [`Food: ${cuisine}, ${budget.toLowerCase()}`]
  if (dietary.length) notes.push(`Dietary: ${dietary.join(', ')}`)
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//date-with-me//EN',
    'BEGIN:VEVENT',
    `UID:${stamp}-date-with-me`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsLocal(toLocalDate(date, minutes))}`,
    `DTEND:${icsLocal(toLocalDate(date, minutes + duration))}`,
    'SUMMARY:Our date ♡',
    `DESCRIPTION:${icsEscape(notes.join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
    ''
  ].join('\r\n')
}
