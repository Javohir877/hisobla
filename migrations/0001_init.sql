-- Tashriflar: faqat kunlik yig'indi. IP, qurilma yoki foydalanuvchi belgisi saqlanmaydi.
CREATE TABLE hits (
  day TEXT NOT NULL,
  page TEXT NOT NULL,
  source TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  visitors INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, page, source)
) WITHOUT ROWID;

-- "Hisobla Biznes"ga qiziqqanlar
CREATE TABLE leads (
  contact TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL,
  firms TEXT NOT NULL,
  pay TEXT NOT NULL,
  source TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);
CREATE INDEX leads_created ON leads (created_at);
