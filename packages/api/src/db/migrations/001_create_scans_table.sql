CREATE TABLE IF NOT EXISTS schema_migrations (
  filename   TEXT        PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scans (
  id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  ref            VARCHAR(255) NOT NULL,
  process        VARCHAR(100) NOT NULL,
  outcome        VARCHAR(20)  NOT NULL CHECK (outcome IN ('success', 'failure')),
  failure_reason VARCHAR(100) NULL,
  blob_url       TEXT         NULL,
  timestamp      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scans_ref       ON scans(ref);
CREATE INDEX IF NOT EXISTS idx_scans_timestamp ON scans(timestamp);
