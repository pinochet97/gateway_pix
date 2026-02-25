# Schema do Banco de Dados

Este documento descreve todas as tabelas do banco de dados PostgreSQL da Plataforma Pix. O schema foi projetado para garantir integridade referencial, rastreabilidade e performance em operações financeiras.

---

## Visão Geral das Tabelas

| Tabela | Módulo | Descrição |
|---|---|---|
| `admin_users` | M1 | Administradores do sistema |
| `clients` | M4 | Clientes cadastrados (PF e PJ) |
| `client_documents` | M4 | Documentos enviados para KYC |
| `client_limits` | M5 | Limites transacionais por cliente |
| `charges` | M6 | Cobranças Pix geradas |
| `payouts` | M8 | Pagamentos de saída (Pix Payout) |
| `ledger_entries` | M3 | Lançamentos contábeis (append-only) |
| `holds` | M5/M9 | Retenções de saldo |
| `refunds` | M12 | Devoluções de pagamentos |
| `fraud_alerts` | M11 | Alertas de fraude |
| `fraud_rules` | M11 | Regras de detecção de fraude |
| `reconciliation_records` | M10 | Registros de conciliação |
| `audit_log` | M1 | Log de auditoria de ações administrativas |
| `migrations` | M2 | Controle de migrações executadas |

---

## Diagrama ER (Simplificado)

```
clients (1) ──── (N) charges
clients (1) ──── (N) payouts
clients (1) ──── (N) ledger_entries
clients (1) ──── (N) holds
clients (1) ──── (N) client_documents
clients (1) ──── (1) client_limits
charges (1) ──── (N) refunds
charges (1) ──── (N) ledger_entries
payouts (1) ──── (N) ledger_entries
```

---

## Detalhamento das Tabelas

### `admin_users`

Armazena os administradores do painel de backoffice.

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | UUID (PK) | Identificador único |
| `email` | VARCHAR(255) UNIQUE | E-mail de login |
| `password_hash` | VARCHAR(255) | Hash bcrypt da senha |
| `name` | VARCHAR(255) | Nome do administrador |
| `role` | VARCHAR(50) | Papel (admin, operator, viewer) |
| `is_active` | BOOLEAN | Se o usuário está ativo |
| `created_at` | TIMESTAMP | Data de criação |
| `updated_at` | TIMESTAMP | Data da última atualização |

### `clients`

Armazena os dados dos clientes cadastrados na plataforma, tanto Pessoa Física (PF) quanto Pessoa Jurídica (PJ).

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | UUID (PK) | Identificador único |
| `type` | VARCHAR(2) | Tipo: PF ou PJ |
| `name` | VARCHAR(255) | Nome completo ou razão social |
| `email` | VARCHAR(255) UNIQUE | E-mail |
| `document` | VARCHAR(20) UNIQUE | CPF ou CNPJ |
| `phone` | VARCHAR(20) | Telefone |
| `trading_name` | VARCHAR(255) | Nome fantasia (PJ) |
| `status` | VARCHAR(20) | Status: PENDING, ACTIVE, BLOCKED, SUSPENDED |
| `kyc_status` | VARCHAR(20) | Status KYC: PENDING, APPROVED, REJECTED |
| `kyc_level` | VARCHAR(5) | Nível KYC: N1, N2, N3 |
| `created_at` | TIMESTAMP | Data de criação |
| `updated_at` | TIMESTAMP | Data da última atualização |

### `ledger_entries`

Tabela central do sistema contábil. Funciona como um **append-only ledger**, onde cada entrada é imutável após a criação. O saldo de um cliente é calculado pela soma de todas as suas entradas.

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | UUID (PK) | Identificador único |
| `client_id` | UUID (FK) | Referência ao cliente |
| `type` | VARCHAR(30) | Tipo da operação (CREDIT_PENDING, CREDIT_AVAILABLE, DEBIT, etc.) |
| `amount` | BIGINT | Valor em centavos (sempre positivo) |
| `balance_available` | BIGINT | Saldo disponível após esta operação |
| `balance_pending` | BIGINT | Saldo pendente após esta operação |
| `description` | TEXT | Descrição da movimentação |
| `reference_type` | VARCHAR(50) | Tipo da referência (charge, payout, refund) |
| `reference_id` | UUID | ID do recurso referenciado |
| `created_at` | TIMESTAMP | Data de criação (imutável) |

### `charges`

Armazena as cobranças Pix geradas pela plataforma.

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | UUID (PK) | Identificador único |
| `client_id` | UUID (FK) | Referência ao cliente |
| `amount` | BIGINT | Valor em centavos |
| `status` | VARCHAR(20) | Status: CREATED, PAID, EXPIRED, CANCELLED |
| `description` | TEXT | Descrição da cobrança |
| `idempotency_key` | VARCHAR(255) UNIQUE | Chave de idempotência |
| `pix_key` | VARCHAR(255) | Chave Pix gerada |
| `qr_code` | TEXT | Payload do QR Code |
| `paid_at` | TIMESTAMP | Data do pagamento |
| `expires_at` | TIMESTAMP | Data de expiração |
| `created_at` | TIMESTAMP | Data de criação |
| `updated_at` | TIMESTAMP | Data da última atualização |

### `payouts`

Armazena as solicitações de pagamento de saída (Pix Payout).

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | UUID (PK) | Identificador único |
| `client_id` | UUID (FK) | Referência ao cliente |
| `amount` | BIGINT | Valor em centavos |
| `status` | VARCHAR(20) | Status: PENDING, PROCESSING, COMPLETED, FAILED |
| `pix_key` | VARCHAR(255) | Chave Pix do destinatário |
| `pix_key_type` | VARCHAR(20) | Tipo da chave (CPF, CNPJ, EMAIL, PHONE, EVP) |
| `description` | TEXT | Descrição do pagamento |
| `provider_id` | VARCHAR(255) | ID da transação no provedor |
| `created_at` | TIMESTAMP | Data de criação |
| `updated_at` | TIMESTAMP | Data da última atualização |

### `audit_log`

Registra todas as ações administrativas realizadas no sistema para fins de auditoria e compliance.

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | UUID (PK) | Identificador único |
| `admin_id` | UUID (FK) | Referência ao admin que executou a ação |
| `action` | VARCHAR(100) | Tipo da ação (kyc.approved, charge.created, etc.) |
| `resource_type` | VARCHAR(50) | Tipo do recurso afetado |
| `resource_id` | UUID | ID do recurso afetado |
| `details` | JSONB | Detalhes adicionais da ação |
| `ip_address` | VARCHAR(45) | IP do admin |
| `created_at` | TIMESTAMP | Data da ação |
