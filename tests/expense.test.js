import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/app.js'

async function client(t) {
  const app = createApp(':memory:')
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    app.locals.db.close()
  })
  return async (path, method = 'GET', body, status = 200) => {
    const res = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.text()
    assert.equal(res.status, status, data)
    return res.headers.get('content-type')?.includes('json') ? JSON.parse(data) : data
  }
}

const sample = { amountMinor: 12550, category: 'Food', date: '2026-12-21' }

test('create, update, read and delete', async (t) => {
  const request = await client(t)
  const row = await request('/expenses', 'POST', sample, 201)
  const path = '/expenses/' + row.id
  assert.equal(row.category, 'food')
  await request(path, 'PATCH', { note: 'Lunch' })
  assert.deepEqual(await request(path), { ...row, note: 'Lunch' })
  await request(path, 'DELETE', undefined, 204)
  await request(path, 'GET', undefined, 404)
  assert.deepEqual(await request('/expenses/summary'), { count: 0, totalMinor: 0, byCategory: [] })
})

test('inclusive filters and grouped sums', async (t) => {
  const request = await client(t)
  for (const changes of [{}, { amountMinor: 50 }, { category: 'rent' }, { date: '2026-12-20' }]) {
    await request('/expenses', 'POST', { ...sample, ...changes }, 201)
  }
  const range = '?from=2026-12-21&to=2026-12-21'
  assert.equal((await request('/expenses' + range + '&category=FOOD')).length, 2)
  assert.deepEqual(await request('/expenses/summary' + range), {
    count: 3,
    totalMinor: 25150,
    byCategory: [
      { category: 'food', count: 2, totalMinor: 12600 },
      { category: 'rent', count: 1, totalMinor: 12550 },
    ],
  })
})

test('invalid inputs leave storage empty', async (t) => {
  const request = await client(t)
  for (const changes of [
    { date: '2026-02-29' },
    { amountMinor: -1 },
    { amountMinor: 1.5 },
    { category: ' ' },
    { id: 2 },
  ]) {
    await request('/expenses', 'POST', { ...sample, ...changes }, 400)
  }
  await request('/expenses?from=2026-12-21&to=2026-12-20', 'GET', undefined, 400)
  assert.deepEqual(await request('/expenses'), [])
})

test('Swagger UI and OpenAPI', async (t) => {
  const request = await client(t)
  assert.match(await request('/docs/'), /swagger-ui/)
  assert.ok((await request('/openapi.json')).paths['/expenses/summary'].get)
})

test('validation and service errors preserve the stored expense', async (t) => {
  const request = await client(t)
  const row = await request('/expenses', 'POST', sample, 201)
  const path = '/expenses/' + row.id
  assert.deepEqual(await request('/expenses/abc', 'GET', undefined, 400), {
    error: 'Invalid expense ID',
  })
  await request(path, 'PATCH', { amountMinor: 0 }, 400)
  assert.deepEqual(await request(path), row)
  await request(path, 'DELETE', undefined, 204)
  assert.deepEqual(await request(path, 'DELETE', undefined, 404), { error: 'Expense not found' })
})

test('list and summary use the same inclusive amount specification', async (t) => {
  const request = await client(t)
  await request('/expenses', 'POST', sample, 201)
  await request('/expenses', 'POST', { ...sample, amountMinor: 20000 }, 201)
  const filters = '?category=food&minMinor=12550&maxMinor=12550'
  assert.equal((await request('/expenses' + filters)).length, 1)
  assert.equal((await request('/expenses/summary' + filters)).totalMinor, 12550)
  await request('/expenses?minMinor=2&maxMinor=1', 'GET', undefined, 400)
})

test('value equality and transactional audit snapshots',async t=>{
 const {ExpenseAmount,ExpenseDate}=await import('../src/modules/expense/expense.validator.js')
 assert.ok(new ExpenseAmount(20).equals(new ExpenseAmount(20)))
 assert.ok(new ExpenseDate(sample.date).equals(new ExpenseDate(sample.date)))
 const app=createApp(':memory:')
 const db=app.locals.db
 t.after(()=>db.close())
 db.exec("INSERT INTO expenses(amountMinor,category,date,note) VALUES(10,'food','2026-01-01','secret'); BEGIN; DELETE FROM expenses; ROLLBACK; UPDATE expenses SET amountMinor=20; DELETE FROM expenses")
 const rows=db.prepare('SELECT * FROM expense_audit ORDER BY seq').all()
 assert.deepEqual(rows.map(r=>r.action),['created','updated','deleted'])
 assert.equal(JSON.parse(rows[1].beforeData).amountMinor,10)
 assert.equal(rows[1].afterData,rows[2].beforeData)
 assert.ok(!JSON.stringify(rows).includes('secret'))
})
