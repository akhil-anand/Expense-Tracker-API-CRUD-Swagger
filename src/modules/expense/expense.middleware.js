import { check } from '../../common/utils/check.js'
import { category, validDate } from './expense.validator.js'

export function validateId(req, res, next) {
  const { id } = req.params
  check(/^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)), 'Invalid expense ID')
  res.locals.id = Number(id)
  next()
}

export function validateFilters(req, res, next) {
  const filters = {}
  for (const [key, value] of Object.entries(req.query)) {
    if (key === 'category') {
      filters.category = category(value)
    } else {
      check(['from', 'to'].includes(key) && validDate(value), 'Invalid filter: ' + key)
      filters[key] = value
    }
  }
  check(!(filters.from > filters.to), 'from must precede or equal to')
  res.locals.filters = filters
  next()
}
