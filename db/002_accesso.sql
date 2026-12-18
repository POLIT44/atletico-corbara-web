CREATE TABLE IF NOT EXISTS atc_accounts (
  email text PRIMARY KEY, name text NOT NULL
);
ALTER TABLE atc_accounts ADD COLUMN IF NOT EXISTS google_sub text;
CREATE TABLE IF NOT EXISTS atc_sessions (
  digest text PRIMARY KEY, email text NOT NULL REFERENCES atc_accounts,
  admin boolean NOT NULL, expires timestamptz NOT NULL
);
