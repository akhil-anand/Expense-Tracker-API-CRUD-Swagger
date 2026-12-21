import test from 'node:test'
import assert from 'node:assert/strict'
import { readEnvironment } from '../src/config/environment.js'

test('configuration defaults and overrides', () => {
  assert.deepEqual(readEnvironment({}), { port: 3000, dbPath: 'expenses.sqlite' })
  assert.deepEqual(readEnvironment({ PORT: '8080', DB_PATH: ':memory:' }),
    { port: 8080, dbPath: ':memory:' })
})

test('invalid ports fail before opening the database', () => {
  for (const PORT of ['-1', '0', '65536', '3.5', 'abc']) {
    assert.throws(() => readEnvironment({ PORT }), /PORT/)
  }
})
