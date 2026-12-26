-- "Hisobla Biznes" kabineti: Telegram orqali kirish, firmalar, eslatmalar
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  tg_id INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  reminders INTEGER NOT NULL DEFAULT 1 CHECK (reminders IN (0, 1)),
  last_sent TEXT NOT NULL DEFAULT '',  -- eslatma oxirgi marta tekshirilgan kun (Toshkent)
  created_at TEXT NOT NULL
);

-- Kod va seans belgilarining o'zi emas, faqat xeshi saqlanadi
CREATE TABLE login_codes (
  hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX login_codes_user ON login_codes (user_id);

CREATE TABLE sessions (
  hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

CREATE TABLE firms (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  taxes TEXT NOT NULL,  -- "payroll,vat" — src/lib/firms.js dagi TAX_GROUPS
  created_at TEXT NOT NULL
);
CREATE INDEX firms_user ON firms (user_id);

CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
