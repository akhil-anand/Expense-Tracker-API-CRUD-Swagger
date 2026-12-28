import { fields } from './expense.validator.js'
import { check } from '../../common/utils/check.js'

export function expenseService(repository) {
  /** @returns {import('./expense.interface.js').Expense} */
  function find(id) {
    const row = repository.find(id)
    check(row, 'Expense not found', 404)
    return row
  }

  return { ...expenseCommands(repository, find), ...expenseQueries(repository, find) }
}
function expenseCommands(repository, find) {
  return {
    /** @param {import('./expense.interface.js').ExpenseInput} body */
    create(body) {
      return repository.insert(fields(body))
    },
    /** @param {import('./expense.interface.js').ExpenseUpdate} body */
    update(id, body) {
      return repository.update(id, fields(body, find(id)))
    },
    remove(id) {
      check(repository.remove(id), 'Expense not found', 404)
    },
  }
}
function expenseQueries(repository, find) {
  return {
    find,
    list: repository.list,
    /**
     * @param {import('./expense.interface.js').ExpenseFilters} filters
     * @returns {import('./expense.interface.js').ExpenseSummary}
     */
    summary(filters) {
      const byCategory = repository.totals(filters)
      const count = byCategory.reduce((n, row) => n + row.count, 0)
      const totalMinor = byCategory.reduce((n, row) => n + row.totalMinor, 0)
      check(Number.isSafeInteger(totalMinor), 'Total exceeds safe integer range', 422)
      return { count, totalMinor, byCategory }
    },
  }
}
