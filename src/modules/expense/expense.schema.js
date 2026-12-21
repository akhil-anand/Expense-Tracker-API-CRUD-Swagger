export function initializeExpenses(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amountMinor INTEGER NOT NULL,
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    note TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS expense_date ON expenses(date);
  CREATE INDEX IF NOT EXISTS expense_category_date ON expenses(category, date);`)
}
