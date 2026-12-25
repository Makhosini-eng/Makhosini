CREATE TABLE IF NOT EXISTS image_jobs (
  id TEXT PRIMARY KEY,
  prompt TEXT NOT NULL,
  style TEXT NOT NULL,
  model TEXT NOT NULL,
  width INTEGER NOT NULL CHECK(width BETWEEN 256 AND 1920),
  height INTEGER NOT NULL CHECK(height BETWEEN 256 AND 1920),
  status TEXT NOT NULL CHECK(status IN ('completed','failed')),
  object_key TEXT,
  created_at TEXT NOT NULL,
  latency_ms INTEGER,
  error_code TEXT
);
CREATE INDEX IF NOT EXISTS idx_image_jobs_created_at ON image_jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_image_jobs_status ON image_jobs(status, created_at DESC);
