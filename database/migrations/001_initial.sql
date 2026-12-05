CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TYPE app_role AS ENUM ('policyholder','insurance_agent','underwriter','claims_officer','finance_officer','administrator');
CREATE TYPE policy_status AS ENUM ('draft','quoted','active','expired','cancelled');
CREATE TYPE claim_status AS ENUM ('submitted','under_review','approved','rejected','appealed','settled');
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE,
  password_hash text NOT NULL, full_name text NOT NULL, role app_role NOT NULL,
  active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE insured_parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid UNIQUE REFERENCES users(id),
  display_name text NOT NULL, contact_email text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, name text NOT NULL,
  description text NOT NULL DEFAULT '', base_rate numeric(12,6) NOT NULL CHECK(base_rate >= 0),
  coverage_limit numeric(14,2) NOT NULL CHECK(coverage_limit > 0), deductible numeric(12,2) NOT NULL CHECK(deductible >= 0),
  active boolean NOT NULL DEFAULT true, rule_version text NOT NULL DEFAULT 'v1', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), insured_party_id uuid NOT NULL REFERENCES insured_parties(id),
  product_id uuid NOT NULL REFERENCES products(id), risk_factor numeric(8,4) NOT NULL CHECK(risk_factor BETWEEN 0.1 AND 10),
  annual_premium numeric(14,2) NOT NULL CHECK(annual_premium >= 0), rule_version text NOT NULL,
  status text NOT NULL DEFAULT 'quoted' CHECK(status IN ('quoted','accepted','expired')),
  created_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL
);
CREATE TABLE policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), policy_number text NOT NULL UNIQUE DEFAULT ('IC-' || upper(substr(encode(gen_random_bytes(8),'hex'),1,12))),
  insured_party_id uuid NOT NULL REFERENCES insured_parties(id), product_id uuid NOT NULL REFERENCES products(id), quote_id uuid UNIQUE REFERENCES quotes(id),
  status policy_status NOT NULL DEFAULT 'active', start_date date NOT NULL, end_date date NOT NULL,
  coverage_limit numeric(14,2) NOT NULL CHECK(coverage_limit > 0), deductible numeric(12,2) NOT NULL CHECK(deductible >= 0),
  annual_premium numeric(14,2) NOT NULL CHECK(annual_premium >= 0), version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(end_date > start_date)
);
CREATE INDEX policies_party_status_idx ON policies(insured_party_id,status);
CREATE INDEX policies_expiry_idx ON policies(end_date) WHERE status='active';
CREATE TABLE endorsements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), policy_id uuid NOT NULL REFERENCES policies(id), requested_by uuid NOT NULL REFERENCES users(id),
  changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='object'), status text NOT NULL CHECK(status IN ('pending','approved','rejected')),
  reviewed_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz
);
CREATE TABLE claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), claim_number text NOT NULL UNIQUE DEFAULT ('CL-' || upper(substr(encode(gen_random_bytes(8),'hex'),1,12))),
  policy_id uuid NOT NULL REFERENCES policies(id), claimant_id uuid NOT NULL REFERENCES insured_parties(id),
  incident_date date NOT NULL, description text NOT NULL CHECK(length(description) BETWEEN 10 AND 2000),
  requested_amount numeric(14,2) NOT NULL CHECK(requested_amount > 0), status claim_status NOT NULL DEFAULT 'submitted',
  assigned_to uuid REFERENCES users(id), version integer NOT NULL DEFAULT 1, idempotency_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX claims_policy_status_idx ON claims(policy_id,status);
CREATE INDEX claims_queue_idx ON claims(status,created_at);
CREATE TABLE documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_party_id uuid NOT NULL REFERENCES insured_parties(id),
  policy_id uuid REFERENCES policies(id), claim_id uuid REFERENCES claims(id), original_name text NOT NULL,
  storage_key text NOT NULL UNIQUE, content_type text NOT NULL, size_bytes bigint NOT NULL CHECK(size_bytes BETWEEN 1 AND 10485760),
  sha256 text NOT NULL, uploaded_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(),
  CHECK(policy_id IS NOT NULL OR claim_id IS NOT NULL)
);
CREATE TABLE decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), claim_id uuid NOT NULL REFERENCES claims(id), actor_id uuid NOT NULL REFERENCES users(id),
  action text NOT NULL CHECK(action IN ('approve','reject','request_evidence','assign','appeal','settle')),
  reason text NOT NULL CHECK(length(reason) BETWEEN 3 AND 1000), amount numeric(14,2), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), claim_id uuid NOT NULL REFERENCES claims(id), idempotency_key text NOT NULL UNIQUE,
  amount numeric(14,2) NOT NULL CHECK(amount > 0), status text NOT NULL CHECK(status IN ('pending','succeeded','failed')),
  provider_reference text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE audit_events (
  id bigserial PRIMARY KEY, actor_id uuid REFERENCES users(id), action text NOT NULL, entity_type text NOT NULL,
  entity_id text NOT NULL, request_id text, details jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_entity_time_idx ON audit_events(entity_type,entity_id,created_at DESC);
CREATE TABLE outbox_events (
  id bigserial PRIMARY KEY, event_type text NOT NULL, aggregate_id uuid NOT NULL, payload jsonb NOT NULL,
  attempts integer NOT NULL DEFAULT 0, next_attempt_at timestamptz NOT NULL DEFAULT now(), last_error text,
  created_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz
);
CREATE TABLE webhook_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id bigint NOT NULL REFERENCES outbox_events(id), target text NOT NULL,
  attempt integer NOT NULL DEFAULT 0, next_attempt_at timestamptz NOT NULL DEFAULT now(), delivered_at timestamptz, last_error text
);
CREATE TABLE webhook_receipts (
  event_id text PRIMARY KEY, event_type text NOT NULL, payload jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION prevent_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'audit_events are immutable'; END $$;
CREATE TRIGGER audit_immutable BEFORE UPDATE OR DELETE ON audit_events FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();
INSERT INTO products(code,name,description,base_rate,coverage_limit,deductible,rule_version) VALUES
('HOME-SYN','Synthetic Home Protect','Demo property protection product',0.012500,500000.00,1000.00,'home-2026.1'),
('AUTO-SYN','Synthetic Auto Protect','Demo vehicle protection product',0.018000,100000.00,500.00,'auto-2026.1')
ON CONFLICT(code) DO NOTHING;
