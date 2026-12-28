const specifications = {
  category: 'category = ?',
  from: 'date >= ?',
  to: 'date <= ?',
  minMinor: 'amountMinor >= ?',
  maxMinor: 'amountMinor <= ?',
}

export class ReportBuilder {
  clauses = []
  args = []
  matching(filters) {
    for (const [key, sql] of Object.entries(specifications)) {
      if (filters[key] === undefined) continue
      this.clauses.push(sql)
      this.args.push(filters[key])
    }
    return this
  }
  build(summary = false) {
    const where = this.clauses.length ? ' WHERE ' + this.clauses.join(' AND ') : ''
    const sql = summary
      ? 'SELECT category, COUNT(*) AS count, SUM(amountMinor) AS totalMinor FROM expenses' +
        where +
        ' GROUP BY category ORDER BY totalMinor DESC, category'
      : 'SELECT * FROM expenses' + where + ' ORDER BY date DESC, id DESC'
    return { sql, args: [...this.args] }
  }
}

export function expenseRepository(db) {
  return {
    find(id) {
      return db.prepare('SELECT * FROM expenses WHERE id = ?').get(id)
    },
    insert({ amountMinor, category, date, note }) {
      return db
        .prepare(
          'INSERT INTO expenses (amountMinor, category, date, note) VALUES (?, ?, ?, ?) RETURNING *',
        )
        .get(amountMinor, category, date, note)
    },
    update(id, { amountMinor, category, date, note }) {
      return db
        .prepare(
          'UPDATE expenses SET amountMinor=?, category=?, date=?, note=? WHERE id=? RETURNING *',
        )
        .get(amountMinor, category, date, note, id)
    },
    remove(id) {
      return db.prepare('DELETE FROM expenses WHERE id=?').run(id).changes
    },
    list(filters) {
      return report(db, filters, false)
    },
    totals(filters) {
      return report(db, filters, true)
    },
  }
}
function report(db, filters, summary) {
  const { sql, args } = new ReportBuilder().matching(filters).build(summary)
  return db.prepare(sql).all(...args)
}
