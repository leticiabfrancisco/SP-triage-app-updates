-- migration: 002_create_proof_of_presence.sql
-- retention: 1 year from timestamp (enforced by infrastructure)
CREATE TABLE IF NOT EXISTS proof_of_presence (
  id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  airport        VARCHAR(20)  NOT NULL,
  kiosk_id       VARCHAR(100) NOT NULL,
  location       VARCHAR(255) NOT NULL,
  qr_instance_id UUID         NOT NULL,
  timestamp      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pop_airport        ON proof_of_presence(airport);
CREATE INDEX IF NOT EXISTS idx_pop_kiosk_id       ON proof_of_presence(kiosk_id);
CREATE INDEX IF NOT EXISTS idx_pop_qr_instance_id ON proof_of_presence(qr_instance_id);
CREATE INDEX IF NOT EXISTS idx_pop_timestamp      ON proof_of_presence(timestamp);
