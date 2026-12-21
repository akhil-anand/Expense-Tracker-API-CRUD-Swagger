import { createApp } from './app.js'
import { readEnvironment } from './config/environment.js'

const { host, port, dbPath } = readEnvironment()
createApp(dbPath).listen(port, host, () => {
  console.log(`Expense Tracker: http://${host}:${port}/docs/`)
})
