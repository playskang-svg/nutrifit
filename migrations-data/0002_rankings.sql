CREATE TABLE IF NOT EXISTS rankings (
  list TEXT NOT NULL, rank INTEGER NOT NULL, product_id TEXT NOT NULL, score REAL, reason TEXT,
  PRIMARY KEY (list, rank)
);
CREATE TABLE IF NOT EXISTS brands (name TEXT PRIMARY KEY, cnt INTEGER, concerns TEXT);
