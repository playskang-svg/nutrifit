-- Coupang Partners links with match type (2026-12-11). product: issued for the exact item (card allowed),
-- search: issued for a search result page (text button only). Rows not in this table get no button.
CREATE TABLE IF NOT EXISTS coupang_links (
  key TEXT PRIMARY KEY, url TEXT NOT NULL, target TEXT, match TEXT NOT NULL, title TEXT, img TEXT, price INTEGER, product_id TEXT, issued_at TEXT
);
CREATE INDEX IF NOT EXISTS coupang_links_match ON coupang_links(match);
