function whereClause(filters) {
  const conditions = { category: 'category = ?', from: 'date >= ?', to: 'date <= ?' }
  const clauses = []
  const args = []
  for (const [key, condition] of Object.entries(conditions)) {
    if (filters[key] === undefined) continue
    clauses.push(condition)
    args.push(filters[key])
  }
  return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', args }
}

export function expenseRepository(db) {
  return {
    find(id) {
      return db.prepare('SELECT * FROM expenses WHERE id = ?').get(id)
    },
    insert({ amountMinor, category, date, note }) {
      return db.prepare('INSERT INTO expenses (amountMinor, category, date, note) VALUES (?, ?, ?, ?) RETURNING *')
        .get(amountMinor, category, date, note)
    },
    update(id, { amountMinor, category, date, note }) {
      return db.prepare('UPDATE expenses SET amountMinor=?, category=?, date=?, note=? WHERE id=? RETURNING *')
        .get(amountMinor, category, date, note, id)
    },
    remove(id) {
      return db.prepare('DELETE FROM expenses WHERE id=?').run(id).changes
    },
    list(filters) {
      const { where, args } = whereClause(filters)
      return db.prepare('SELECT * FROM expenses' + where + ' ORDER BY date DESC, id DESC').all(...args)
    },
    totals(filters) {
      const { where, args } = whereClause(filters)
      return db.prepare(`SELECT category, COUNT(*) AS count, SUM(amountMinor) AS totalMinor
        FROM expenses${where} GROUP BY category ORDER BY totalMinor DESC, category`).all(...args)
    }
  }
}
