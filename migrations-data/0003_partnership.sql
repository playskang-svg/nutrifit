-- Partnership inquiries (제휴 문의). Additive only; rows are never deleted (status changes instead).
CREATE TABLE IF NOT EXISTS partnership_inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  company TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  budget TEXT,
  schedule TEXT,
  answers TEXT,
  message TEXT NOT NULL,
  agree_privacy INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT,
  user_agent TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS partnership_inquiries_created ON partnership_inquiries(created_at);
CREATE INDEX IF NOT EXISTS partnership_inquiries_ip ON partnership_inquiries(ip_hash, created_at);
