import { createApp } from './app.js'
import { readEnvironment } from './config/environment.js'

const { port, dbPath } = readEnvironment()
createApp(dbPath).listen(port, '127.0.0.1', () => {
  console.log(`Expense Tracker: http://127.0.0.1:${port}/docs/`)
})
