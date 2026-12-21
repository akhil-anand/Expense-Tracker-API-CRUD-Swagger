import { check } from '../../common/utils/check.js'

export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)
    && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value
}

export function category(value) {
  check(typeof value === 'string' && value.trim() && value.length <= 60, 'Invalid category')
  return value.trim().toLowerCase()
}

export function fields(body, previous = {}) {
  check(body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length,
    'Provide an expense object')
  check(Object.keys(body).every(k => ['amountMinor', 'category', 'date', 'note'].includes(k)),
    'Unknown expense field')
  const { amountMinor, category: name, date, note = '' } = { ...previous, ...body }
  check(Number.isSafeInteger(amountMinor) && amountMinor > 0 && amountMinor <= 1e9,
    'amountMinor must be an integer from 1 to 1000000000')
  check(validDate(date), 'Use a valid YYYY-MM-DD date')
  check(typeof note === 'string' && note.length <= 500, 'Invalid note')
  return { amountMinor, category: category(name), date, note: note.trim() }
}
