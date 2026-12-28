export function initializeExpenses(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amountMinor INTEGER NOT NULL,
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    note TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS expense_date ON expenses(date);
  CREATE INDEX IF NOT EXISTS expense_category_date ON expenses(category, date);
  CREATE TABLE IF NOT EXISTS expense_audit(
    seq INTEGER PRIMARY KEY, expenseId INTEGER NOT NULL, action TEXT NOT NULL,
    recordedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, beforeData TEXT, afterData TEXT
  );
  CREATE INDEX IF NOT EXISTS audit_expense ON expense_audit(expenseId,seq);
  CREATE TRIGGER IF NOT EXISTS expense_created AFTER INSERT ON expenses BEGIN
    INSERT INTO expense_audit(expenseId,action,afterData) VALUES(NEW.id,'created',${snapshot('NEW')});
  END;
  CREATE TRIGGER IF NOT EXISTS expense_updated AFTER UPDATE ON expenses BEGIN
    INSERT INTO expense_audit(expenseId,action,beforeData,afterData) VALUES(NEW.id,'updated',${snapshot('OLD')},${snapshot('NEW')});
  END;
  CREATE TRIGGER IF NOT EXISTS expense_deleted AFTER DELETE ON expenses BEGIN
    INSERT INTO expense_audit(expenseId,action,beforeData) VALUES(OLD.id,'deleted',${snapshot('OLD')});
  END;`)
}

// Exclude free-text notes from the retained audit record.
function snapshot(row){
 return `json_object('amountMinor',${row}.amountMinor,'category',${row}.category,'date',${row}.date)`
}
