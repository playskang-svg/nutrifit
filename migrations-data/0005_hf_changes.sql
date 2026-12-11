-- Notified-ingredient status against the latest MFDS 고시전문 (2026-12-11).
-- status: active | deleted | changed. Source file: <src>/mfds/out/hf-ingredients-changes.json.
-- Deleted rows stay in hf_ingredients for history; pages hide their 기능성 문구 and purchase links.
CREATE TABLE IF NOT EXISTS hf_changes (
  id TEXT PRIMARY KEY, code TEXT, name TEXT NOT NULL, status TEXT NOT NULL, notice TEXT, notice_date TEXT, effective TEXT, fields TEXT, note TEXT, match TEXT
);
CREATE INDEX IF NOT EXISTS hf_changes_status ON hf_changes(status);