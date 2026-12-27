CREATE TABLE IF NOT EXISTS internships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  location TEXT NOT NULL,
  category TEXT NOT NULL,
  stipend TEXT NOT NULL,
  duration TEXT NOT NULL,
  description TEXT NOT NULL,
  deadline TEXT,
  application_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_internships_active_created
  ON internships (is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_internships_category
  ON internships (category);
CREATE INDEX IF NOT EXISTS idx_internships_location
  ON internships (location);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  internship_id INTEGER REFERENCES internships(id) ON DELETE SET NULL,
  internship_title TEXT NOT NULL,
  company TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  cover_letter TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (internship_id, email)
);

CREATE INDEX IF NOT EXISTS idx_applications_internship
  ON applications (internship_id);
CREATE INDEX IF NOT EXISTS idx_applications_created
  ON applications (created_at DESC);
