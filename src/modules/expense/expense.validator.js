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

export class ExpenseAmount {
 constructor(minor){
  check(Number.isSafeInteger(minor) && minor>0 && minor<=1e9,'amountMinor must be an integer from 1 to 1000000000')
  this.minor=minor
  Object.freeze(this)
 }
 equals(other){return other instanceof ExpenseAmount && other.minor===this.minor}
}
export class ExpenseDate {
 constructor(value){
   check(validDate(value),'Use a valid YYYY-MM-DD date')
   this.iso=value
   Object.freeze(this)
 }
 equals(other){return other instanceof ExpenseDate && this.iso===other.iso}
}
export function fields(body, previous = {}) {
  check(body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length,
    'Provide an expense object')
  check(Object.keys(body).every(k => ['amountMinor', 'category', 'date', 'note'].includes(k)),
    'Unknown expense field')
  const { amountMinor, category: name, date, note = '' } = { ...previous, ...body }
  const amount=new ExpenseAmount(amountMinor)
  const day=new ExpenseDate(date)
  check(typeof note === 'string' && note.length <= 500, 'Invalid note')
  return { amountMinor:amount.minor, category: category(name), date:day.iso, note: note.trim() }
}
