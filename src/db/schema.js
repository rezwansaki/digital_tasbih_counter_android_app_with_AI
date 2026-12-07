export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS tasbih_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  meaning TEXT NOT NULL DEFAULT '',
  target_count INTEGER NOT NULL CHECK (target_count > 0),
  current_count INTEGER NOT NULL DEFAULT 0 CHECK (current_count >= 0),
  current_cycle INTEGER NOT NULL DEFAULT 1 CHECK (current_cycle >= 1),
  total_count INTEGER NOT NULL DEFAULT 0 CHECK (total_count >= 0),
  is_preset INTEGER NOT NULL DEFAULT 0 CHECK (is_preset IN (0, 1)),
  is_active INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasbih_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tasbih_id INTEGER NOT NULL,
  tasbih_name TEXT NOT NULL,
  count_value INTEGER NOT NULL CHECK (count_value >= 0),
  target_count INTEGER NOT NULL CHECK (target_count > 0),
  cycle_number INTEGER NOT NULL DEFAULT 1 CHECK (cycle_number >= 1),
  is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
  recorded_date TEXT NOT NULL,
  recorded_time TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (tasbih_id) REFERENCES tasbih_items(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasbih_items_sort
  ON tasbih_items (sort_order ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_tasbih_items_active
  ON tasbih_items (is_active);

CREATE INDEX IF NOT EXISTS idx_tasbih_history_date_time
  ON tasbih_history (recorded_date DESC, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_tasbih_history_tasbih_id
  ON tasbih_history (tasbih_id);
`;
