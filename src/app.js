import express from 'express'
import { spec } from './docs/swagger.js'
import swagger from 'swagger-ui-express'
import { createExpenseModule } from './modules/expense/expense.module.js'
import { openDatabase } from './config/database.js'
import { notFound, handleError } from './common/middleware/error.middleware.js'

export function createApp(filename) {
  const db = openDatabase(filename)

  const app = express()
  app.locals.db = db
  app.use(express.json({ limit: '16kb' }))
  app.use('/docs', swagger.serve, swagger.setup(spec))
  app.get('/openapi.json', (req, res) => res.json(spec))
  app.use('/expenses', createExpenseModule(db))
  app.use(notFound)
  app.use(handleError)
  return app
}
