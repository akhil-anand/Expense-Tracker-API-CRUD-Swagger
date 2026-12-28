/**
 * @typedef {object} ExpenseInput
 * @property {number} amountMinor Positive integer in minor currency units.
 * @property {string} category
 * @property {string} date Calendar date in YYYY-MM-DD format.
 * @property {string} [note]
 *
 * @typedef {Required<ExpenseInput> & { id: number }} Expense
 * @typedef {Partial<ExpenseInput>} ExpenseUpdate
 * @typedef {{ category?: string, from?: string, to?: string, minMinor?: number, maxMinor?: number }} ExpenseFilters
 * @typedef {{ count: number, totalMinor: number }} Totals
 * @typedef {Totals & { byCategory: Array<Totals & { category: string }> }} ExpenseSummary
 */
export {}
