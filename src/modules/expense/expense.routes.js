import { Router } from 'express'
import { validateFilters, validateId } from './expense.middleware.js'

export function expenseRoutes(controller) {
  const router = Router()
  router.post('/', controller.create)
  router.get('/', validateFilters, controller.list)
  router.get('/summary', validateFilters, controller.summary)
  router.get('/:id', validateId, controller.get)
  router.patch('/:id', validateId, controller.update)
  router.delete('/:id', validateId, controller.remove)
  return router
}
