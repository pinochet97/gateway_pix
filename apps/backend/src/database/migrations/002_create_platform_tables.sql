-- Migration: 002_create_platform_tables
-- Description: Create all core platform tables (users, KYC, charges, payouts, ledger, holds, limits, refunds, audit_log)
-- Date: 2026-02-25

-- ═══════════════════════════════════════════════════════════════════
-- CLIENTS (PF / PJ)
-- ═══════════════════════════════════════════════════════════════════

CREATE TYPE client_type AS ENUM ('PF', 'PJ');
CREATE TYPE client_level AS ENUM ('N1', 'N2', 'N3');
CREATE TYPE client_status AS ENUM ('PENDING', 'ACTIVE', 'BLOCKED', 'SUSPENDED');
CREATE TYPE kyc_status AS ENUM ('PENDING', 'APPROVED', 'APPROVED_LIMITED', 'REJECTED');

CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type client_type NOT NULL,
  level client_level NOT NULL DEFAULT 'N1',
  status client_status NOT NULL DEFAULT 'PENDING',

  -- PF fields
  name VARCHAR(255),
  cpf VARCHAR(14) UNIQUE,
  birth_date DATE,

  -- PJ fields
  company_name VARCHAR(255),
  cnpj VARCHAR(18) UNIQUE,
  legal_representative VARCHAR(255),

  -- Common fields
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  address_street VARCHAR(255),
  address_number VARCHAR(20),
  address_complement VARCHAR(100),
  address_neighborhood VARCHAR(100),
  address_city VARCHAR(100),
  address_state VARCHAR(2),
  address_zip VARCHAR(10),

  -- KYC
  kyc_status kyc_status NOT NULL DEFAULT 'PENDING',
  kyc_reviewed_by UUID REFERENCES admin_users(id),
  kyc_reviewed_at TIMESTAMPTZ,
  kyc_rejection_reason TEXT,
  kyc_notes TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_cpf ON clients(cpf) WHERE cpf IS NOT NULL;
CREATE INDEX idx_clients_cnpj ON clients(cnpj) WHERE cnpj IS NOT NULL;
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_clients_status ON clients(status);
CREATE INDEX idx_clients_kyc_status ON clients(kyc_status);
CREATE INDEX idx_clients_level ON clients(level);

-- ═══════════════════════════════════════════════════════════════════
-- CLIENT LIMITS
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS client_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  level client_level NOT NULL,

  -- Daily limits (in cents)
  daily_charge_limit BIGINT NOT NULL DEFAULT 500000,       -- R$ 5.000,00
  daily_payout_limit BIGINT NOT NULL DEFAULT 200000,       -- R$ 2.000,00
  single_charge_limit BIGINT NOT NULL DEFAULT 100000,      -- R$ 1.000,00
  single_payout_limit BIGINT NOT NULL DEFAULT 50000,       -- R$ 500,00

  -- Counters (reset daily)
  daily_charge_used BIGINT NOT NULL DEFAULT 0,
  daily_payout_used BIGINT NOT NULL DEFAULT 0,
  daily_charge_count INT NOT NULL DEFAULT 0,
  daily_payout_count INT NOT NULL DEFAULT 0,
  last_reset_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(client_id)
);

CREATE INDEX idx_client_limits_client ON client_limits(client_id);

-- ═══════════════════════════════════════════════════════════════════
-- CHARGES (Pix Cobrança)
-- ═══════════════════════════════════════════════════════════════════

CREATE TYPE charge_status AS ENUM ('CREATED', 'EXPIRED', 'CANCELLED', 'PAID', 'FAILED');

CREATE TABLE IF NOT EXISTS charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  idempotency_key VARCHAR(255) NOT NULL UNIQUE,

  amount BIGINT NOT NULL,                    -- em centavos
  description TEXT,
  status charge_status NOT NULL DEFAULT 'CREATED',

  -- Provider data
  provider_charge_id VARCHAR(255),
  qr_code_base64 TEXT,
  qr_code_text TEXT,

  -- Payer info (optional)
  payer_name VARCHAR(255),
  payer_cpf VARCHAR(14),
  payer_cnpj VARCHAR(18),

  -- Timestamps
  expires_at TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  paid_amount BIGINT,
  cancelled_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,

  external_reference VARCHAR(255),
  metadata JSONB DEFAULT '{}',

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_charges_client ON charges(client_id);
CREATE INDEX idx_charges_status ON charges(status);
CREATE INDEX idx_charges_idempotency ON charges(idempotency_key);
CREATE INDEX idx_charges_provider_id ON charges(provider_charge_id);
CREATE INDEX idx_charges_created_at ON charges(created_at);
CREATE INDEX idx_charges_expires_at ON charges(expires_at) WHERE status = 'CREATED';

-- ═══════════════════════════════════════════════════════════════════
-- PAYOUTS (Pix Envio)
-- ═══════════════════════════════════════════════════════════════════

CREATE TYPE payout_status AS ENUM ('REQUESTED', 'VALIDATED', 'PROCESSING', 'SUCCESS', 'FAILED', 'CANCELLED');
CREATE TYPE pix_key_type AS ENUM ('cpf', 'cnpj', 'email', 'phone', 'random');

CREATE TABLE IF NOT EXISTS payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  idempotency_key VARCHAR(255) NOT NULL UNIQUE,

  amount BIGINT NOT NULL,                    -- em centavos
  pix_key_type pix_key_type NOT NULL,
  pix_key VARCHAR(255) NOT NULL,
  description TEXT,
  status payout_status NOT NULL DEFAULT 'REQUESTED',

  -- Provider data
  provider_payout_id VARCHAR(255),
  receipt_url TEXT,

  -- Timestamps
  validated_at TIMESTAMPTZ,
  processing_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  failure_reason TEXT,

  -- Who approved (for manual approval flows)
  approved_by UUID REFERENCES admin_users(id),

  external_reference VARCHAR(255),
  metadata JSONB DEFAULT '{}',

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payouts_client ON payouts(client_id);
CREATE INDEX idx_payouts_status ON payouts(status);
CREATE INDEX idx_payouts_idempotency ON payouts(idempotency_key);
CREATE INDEX idx_payouts_provider_id ON payouts(provider_payout_id);
CREATE INDEX idx_payouts_created_at ON payouts(created_at);

-- ═══════════════════════════════════════════════════════════════════
-- LEDGER ENTRIES (append-only)
-- ═══════════════════════════════════════════════════════════════════

CREATE TYPE ledger_entry_type AS ENUM (
  'CREDIT_PENDING',
  'CREDIT_AVAILABLE',
  'DEBIT_PENDING',
  'DEBIT_AVAILABLE',
  'HOLD',
  'RELEASE_HOLD',
  'REFUND',
  'ADJUSTMENT',
  'FEE'
);

CREATE TYPE ledger_entry_status AS ENUM ('PENDING', 'CONFIRMED', 'REVERSED');

CREATE TABLE IF NOT EXISTS ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),

  type ledger_entry_type NOT NULL,
  status ledger_entry_status NOT NULL DEFAULT 'CONFIRMED',
  amount BIGINT NOT NULL,                    -- positivo = crédito, negativo = débito

  -- Balance snapshot after this entry
  balance_available BIGINT NOT NULL DEFAULT 0,
  balance_pending BIGINT NOT NULL DEFAULT 0,

  -- Reference to the source operation
  reference_type VARCHAR(50),                -- 'charge', 'payout', 'refund', 'adjustment', 'hold'
  reference_id UUID,

  description TEXT,
  metadata JSONB DEFAULT '{}',

  -- If this is a reversal, link to original entry
  reversed_entry_id UUID REFERENCES ledger_entries(id),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- NEVER UPDATE OR DELETE ledger entries (append-only)
CREATE INDEX idx_ledger_client ON ledger_entries(client_id);
CREATE INDEX idx_ledger_type ON ledger_entries(type);
CREATE INDEX idx_ledger_reference ON ledger_entries(reference_type, reference_id);
CREATE INDEX idx_ledger_created_at ON ledger_entries(created_at);
CREATE INDEX idx_ledger_client_created ON ledger_entries(client_id, created_at DESC);

-- ═══════════════════════════════════════════════════════════════════
-- HOLDS (temporary balance holds)
-- ═══════════════════════════════════════════════════════════════════

CREATE TYPE hold_status AS ENUM ('ACTIVE', 'RELEASED', 'EXPIRED');
CREATE TYPE hold_reason AS ENUM ('PAYOUT_PROCESSING', 'RISK_REVIEW', 'SETTLEMENT_DELAY', 'MANUAL');

CREATE TABLE IF NOT EXISTS holds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  amount BIGINT NOT NULL,
  reason hold_reason NOT NULL,
  status hold_status NOT NULL DEFAULT 'ACTIVE',

  reference_type VARCHAR(50),
  reference_id UUID,

  description TEXT,
  expires_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  released_by UUID REFERENCES admin_users(id),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_holds_client ON holds(client_id);
CREATE INDEX idx_holds_status ON holds(status);
CREATE INDEX idx_holds_expires ON holds(expires_at) WHERE status = 'ACTIVE';

-- ═══════════════════════════════════════════════════════════════════
-- REFUNDS
-- ═══════════════════════════════════════════════════════════════════

CREATE TYPE refund_status AS ENUM ('REQUESTED', 'PROCESSING', 'SUCCESS', 'FAILED');

CREATE TABLE IF NOT EXISTS refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  charge_id UUID REFERENCES charges(id),
  payout_id UUID REFERENCES payouts(id),

  amount BIGINT NOT NULL,
  reason TEXT NOT NULL,
  status refund_status NOT NULL DEFAULT 'REQUESTED',

  provider_refund_id VARCHAR(255),
  processed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,

  requested_by UUID REFERENCES admin_users(id),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refunds_client ON refunds(client_id);
CREATE INDEX idx_refunds_charge ON refunds(charge_id);
CREATE INDEX idx_refunds_payout ON refunds(payout_id);
CREATE INDEX idx_refunds_status ON refunds(status);

-- ═══════════════════════════════════════════════════════════════════
-- AUDIT LOG
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_type VARCHAR(50) NOT NULL,           -- 'admin', 'system', 'webhook', 'job'
  actor_id UUID,                             -- admin_users.id or NULL for system
  action VARCHAR(100) NOT NULL,              -- 'kyc.approve', 'payout.cancel', 'hold.create', etc.
  resource_type VARCHAR(50) NOT NULL,        -- 'client', 'charge', 'payout', 'ledger', 'hold', 'refund'
  resource_id UUID,

  details JSONB DEFAULT '{}',                -- Additional context
  ip_address VARCHAR(45),
  user_agent TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_actor ON audit_log(actor_type, actor_id);
CREATE INDEX idx_audit_action ON audit_log(action);
CREATE INDEX idx_audit_resource ON audit_log(resource_type, resource_id);
CREATE INDEX idx_audit_created_at ON audit_log(created_at);

-- ═══════════════════════════════════════════════════════════════════
-- ANTIFRAUD ALERTS
-- ═══════════════════════════════════════════════════════════════════

CREATE TYPE alert_severity AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE alert_status AS ENUM ('OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED');

CREATE TABLE IF NOT EXISTS antifraud_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  rule_name VARCHAR(100) NOT NULL,
  severity alert_severity NOT NULL,
  status alert_status NOT NULL DEFAULT 'OPEN',

  description TEXT NOT NULL,
  details JSONB DEFAULT '{}',

  -- Action taken
  action_taken VARCHAR(100),                 -- 'hold_applied', 'limit_reduced', 'blocked'
  action_details JSONB DEFAULT '{}',

  resolved_by UUID REFERENCES admin_users(id),
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_client ON antifraud_alerts(client_id);
CREATE INDEX idx_alerts_status ON antifraud_alerts(status);
CREATE INDEX idx_alerts_severity ON antifraud_alerts(severity);
CREATE INDEX idx_alerts_created_at ON antifraud_alerts(created_at);

-- ═══════════════════════════════════════════════════════════════════
-- RECONCILIATION
-- ═══════════════════════════════════════════════════════════════════

CREATE TYPE reconciliation_status AS ENUM ('PENDING', 'MATCHED', 'MISMATCH', 'RESOLVED');
CREATE TYPE reconciliation_type AS ENUM ('CHARGE_PAID_NO_CREDIT', 'DEBIT_NO_CONFIRMATION', 'DUPLICATE', 'OTHER');

CREATE TABLE IF NOT EXISTS reconciliation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type reconciliation_type NOT NULL,
  status reconciliation_status NOT NULL DEFAULT 'PENDING',

  charge_id UUID REFERENCES charges(id),
  payout_id UUID REFERENCES payouts(id),
  ledger_entry_id UUID REFERENCES ledger_entries(id),

  expected_amount BIGINT,
  actual_amount BIGINT,
  difference BIGINT,

  description TEXT,
  resolution_notes TEXT,
  resolved_by UUID REFERENCES admin_users(id),
  resolved_at TIMESTAMPTZ,

  reconciliation_date DATE NOT NULL DEFAULT CURRENT_DATE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recon_status ON reconciliation_items(status);
CREATE INDEX idx_recon_date ON reconciliation_items(reconciliation_date);
CREATE INDEX idx_recon_type ON reconciliation_items(type);

-- Record this migration
INSERT INTO schema_migrations (migration_name) VALUES ('002_create_platform_tables')
ON CONFLICT (migration_name) DO NOTHING;
