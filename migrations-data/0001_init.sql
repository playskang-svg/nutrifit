-- D1 'nutrifit-data' (binding DATA). Public datasets + member data, kept apart from the CMS database 'nutrifit'.
CREATE TABLE IF NOT EXISTS foods (
  code TEXT PRIMARY KEY, name TEXT NOT NULL, grp TEXT, rep TEXT, sub TEXT, data_type TEXT, origin TEXT, basis TEXT,
  serving_amt REAL, serving_unit TEXT, kcal REAL, carb REAL, protein REAL, fat REAL, sugar REAL, fiber REAL, sodium REAL,
  n TEXT, basedate TEXT, maker TEXT, publish_at TEXT, src TEXT
);
CREATE INDEX IF NOT EXISTS foods_grp ON foods(grp, kcal);
CREATE INDEX IF NOT EXISTS foods_rep ON foods(rep);
CREATE INDEX IF NOT EXISTS foods_maker ON foods(maker);
CREATE INDEX IF NOT EXISTS foods_publish ON foods(publish_at);
CREATE TABLE IF NOT EXISTS food_top (
  nutrient TEXT NOT NULL, rank INTEGER NOT NULL, code TEXT, name TEXT, per100 REAL, per_serving REAL, serving_amt REAL, serving_unit TEXT,
  PRIMARY KEY (nutrient, rank)
);
CREATE TABLE IF NOT EXISTS food_groups (grp TEXT PRIMARY KEY, cnt INTEGER, sample TEXT);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, report_no TEXT, name TEXT NOT NULL, company TEXT, brand TEXT, permit_date TEXT, shape TEXT, is_material INTEGER DEFAULT 0,
  functionality TEXT, intake TEXT, caution TEXT, raw_materials TEXT, standard TEXT, storage TEXT, shelf_life TEXT,
  ingredients TEXT, concerns TEXT, risk_count INTEGER DEFAULT 0, publish_at TEXT, src TEXT
);
CREATE INDEX IF NOT EXISTS products_company ON products(company);
CREATE INDEX IF NOT EXISTS products_publish ON products(publish_at);
CREATE TABLE IF NOT EXISTS hf_ingredients (
  id TEXT PRIMARY KEY, name TEXT, kind TEXT, functionality TEXT, daily_intake TEXT, caution TEXT, nutrient_slug TEXT, src TEXT
);
CREATE INDEX IF NOT EXISTS hf_ingredients_slug ON hf_ingredients(nutrient_slug);
CREATE TABLE IF NOT EXISTS risk_items (
  id TEXT PRIMARY KEY, product TEXT, company TEXT, reason TEXT, method TEXT, grade TEXT, date TEXT, kind TEXT, item_type TEXT, hf INTEGER DEFAULT 0, name_en TEXT, report_no TEXT, src TEXT
);
CREATE INDEX IF NOT EXISTS risk_items_report ON risk_items(report_no);
CREATE INDEX IF NOT EXISTS risk_items_kind ON risk_items(kind, date);
CREATE TABLE IF NOT EXISTS recipes (
  id TEXT PRIMARY KEY, name TEXT, category TEXT, method TEXT, kcal REAL, carb REAL, protein REAL, fat REAL, sodium REAL,
  ingredients TEXT, steps TEXT, tip TEXT, hashtag TEXT, image TEXT, src TEXT, publish_at TEXT
);
CREATE TABLE IF NOT EXISTS deeplinks (key TEXT PRIMARY KEY, url TEXT NOT NULL, issued_at TEXT);
-- Members. Rows are never deleted: removal sets deleted_at.
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, pw_hash TEXT, provider TEXT NOT NULL, provider_id TEXT NOT NULL,
  nickname TEXT, created_at TEXT, last_login_at TEXT, deleted_at TEXT,
  UNIQUE (provider, provider_id)
);
CREATE TABLE IF NOT EXISTS member_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT, member_id INTEGER NOT NULL, kind TEXT NOT NULL, ref TEXT, title TEXT, data TEXT,
  day TEXT, created_at TEXT, deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS member_items_kind ON member_items(member_id, kind, day);
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, member_id INTEGER, topic TEXT, title TEXT NOT NULL, body TEXT, profile TEXT,
  status TEXT DEFAULT 'received', answer TEXT, answered_by TEXT, answered_at TEXT, created_at TEXT, publish_at TEXT
);
