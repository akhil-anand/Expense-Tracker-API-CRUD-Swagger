import { initializeExpenses } from './expense.schema.js'
import { expenseRepository } from './expense.repository.js'
import { expenseService } from './expense.service.js'
import { expenseController } from './expense.controller.js'
import { expenseRoutes } from './expense.routes.js'

export function createExpenseModule(db) {
  initializeExpenses(db)
  const repository = expenseRepository(db)
  const service = expenseService(repository)
  const controller = expenseController(service)
  return expenseRoutes(controller)
}
