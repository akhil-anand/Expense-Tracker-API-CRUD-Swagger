const properties = {
  amountMinor: {
    type: 'integer',
    minimum: 1,
    maximum: 1e9,
    example: 12550,
    description: 'Amount in minor units, e.g. paise',
  },
  category: { type: 'string', minLength: 1, maxLength: 60, example: 'food' },
  date: { type: 'string', format: 'date', example: '2026-12-21' },
  note: { type: 'string', maxLength: 500, example: 'Lunch' },
}
const integer = { type: 'integer' }
const expense = { type: 'object', properties: { id: integer, ...properties } }
const totals = { count: integer, totalMinor: integer }
const summary = {
  type: 'object',
  properties: {
    ...totals,
    byCategory: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: properties.category,
          ...totals,
        },
      },
    },
  },
}
const filters = ['category', 'from', 'to'].map((name) => ({
  name,
  in: 'query',
  schema: name === 'category' ? { type: 'string' } : { type: 'string', format: 'date' },
}))
for (const name of ['minMinor', 'maxMinor'])
  filters.push({ name, in: 'query', schema: { type: 'integer', minimum: 0 } })
const content = (schema) => ({ 'application/json': { schema } })
const body = (required) => ({
  required: true,
  content: content({
    type: 'object',
    properties,
    additionalProperties: false,
    minProperties: 1,
    ...(required && { required }),
  }),
})
const responses = (schema, code = 200) => ({
  [code]: { description: 'Success', ...(schema && { content: content(schema) }) },
  default: {
    description: 'Error',
    content: content({ type: 'object', properties: { error: { type: 'string' } } }),
  },
})

export const spec = {
  openapi: '3.0.3',
  info: {
    title: 'Expense Tracker',
    version: '1.0.0',
    description: 'Date filters include both endpoints. Use one currency throughout.',
  },
  paths: {
    '/expenses': {
      get: {
        summary: 'List newest first',
        parameters: filters,
        responses: responses({ type: 'array', items: expense }),
      },
      post: {
        summary: 'Add expense',
        requestBody: body(['amountMinor', 'category', 'date']),
        responses: responses(expense, 201),
      },
    },
    '/expenses/summary': {
      get: {
        summary: 'Total spending and breakdown by category',
        parameters: filters,
        responses: responses(summary),
      },
    },
    '/expenses/{id}': {
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } },
      ],
      get: { summary: 'Find expense', responses: responses(expense) },
      patch: {
        summary: 'Change selected fields',
        requestBody: body(),
        responses: responses(expense),
      },
      delete: { summary: 'Delete expense', responses: responses(null, 204) },
    },
  },
}
