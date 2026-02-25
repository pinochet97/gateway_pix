# Referência da API

Esta documentação descreve todos os endpoints disponíveis na API da Plataforma Pix. Todos os endpoints protegidos requerem um token JWT válido no header `Authorization: Bearer <token>`.

A URL base da API é `http://localhost:3000/api/v1`.

---

## Autenticação

### POST `/api/v1/auth/login`

Autentica um administrador e retorna um token JWT.

**Request Body:**

```json
{
  "email": "admin@pixplatform.com",
  "password": "Admin@123456"
}
```

**Response (200):**

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "admin": {
      "id": "uuid",
      "email": "admin@pixplatform.com",
      "name": "Administrador",
      "role": "admin"
    }
  }
}
```

### GET `/api/v1/auth/me`

Retorna os dados do administrador autenticado.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "admin@pixplatform.com",
    "name": "Administrador",
    "role": "admin"
  }
}
```

---

## Health Check

### GET `/health`

Verifica o estado geral do sistema.

**Response (200):**

```json
{
  "status": "healthy",
  "version": "1.0.0",
  "uptime": 12345,
  "timestamp": "2026-02-25T00:00:00.000Z",
  "services": {
    "database": { "status": "healthy", "latency": 2 }
  },
  "memory": {
    "heapUsed": 15000000,
    "heapTotal": 17000000
  }
}
```

### GET `/health/liveness`

Probe de liveness para Kubernetes.

### GET `/health/readiness`

Probe de readiness para Kubernetes.

---

## Clientes

### GET `/api/v1/clients`

Lista todos os clientes cadastrados. Suporta filtros por query string.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `status` | string | Filtrar por status (`ACTIVE`, `PENDING`, `BLOCKED`, `SUSPENDED`) |
| `kyc_status` | string | Filtrar por status KYC (`PENDING`, `APPROVED`, `REJECTED`) |
| `search` | string | Buscar por nome, CPF, CNPJ ou e-mail |
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |

**Response (200):**

```json
{
  "success": true,
  "data": {
    "clients": [...],
    "total": 5,
    "page": 1,
    "limit": 20
  }
}
```

### POST `/api/v1/clients`

Cria um novo cliente (PF ou PJ).

**Request Body (PF):**

```json
{
  "type": "PF",
  "name": "João Silva",
  "email": "joao@email.com",
  "document": "123.456.789-00",
  "phone": "+5511999999999"
}
```

**Request Body (PJ):**

```json
{
  "type": "PJ",
  "name": "Empresa LTDA",
  "email": "contato@empresa.com",
  "document": "12.345.678/0001-90",
  "phone": "+5511999999999",
  "trading_name": "Empresa"
}
```

### GET `/api/v1/clients/:id`

Retorna os detalhes de um cliente específico.

### PUT `/api/v1/clients/:id`

Atualiza os dados de um cliente.

### POST `/api/v1/clients/:id/kyc/approve`

Aprova o KYC de um cliente, alterando seu status para `ACTIVE` e KYC para `APPROVED`.

### POST `/api/v1/clients/:id/kyc/reject`

Rejeita o KYC de um cliente.

**Request Body:**

```json
{
  "reason": "Documentação inválida"
}
```

---

## Cobranças (Charges)

### GET `/api/v1/charges`

Lista todas as cobranças. Suporta filtros.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `status` | string | Filtrar por status (`CREATED`, `PAID`, `EXPIRED`, `CANCELLED`) |
| `client_id` | uuid | Filtrar por cliente |
| `page` | number | Página |
| `limit` | number | Itens por página |

### POST `/api/v1/charges`

Cria uma nova cobrança Pix.

**Request Body:**

```json
{
  "client_id": "uuid",
  "amount": 10000,
  "description": "Pagamento de serviço",
  "idempotency_key": "unique-key-123"
}
```

O campo `amount` é em centavos (R$ 100,00 = 10000).

### GET `/api/v1/charges/:id`

Retorna os detalhes de uma cobrança específica.

### POST `/api/v1/charges/:id/simulate-payment`

**Apenas em ambiente de desenvolvimento.** Simula o pagamento de uma cobrança, acionando o fluxo completo de crédito no ledger.

### POST `/api/v1/charges/:id/cancel`

Cancela uma cobrança que ainda não foi paga.

---

## Payouts

### GET `/api/v1/payouts`

Lista todos os payouts.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `status` | string | Filtrar por status (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`) |
| `client_id` | uuid | Filtrar por cliente |

### POST `/api/v1/payouts`

Cria uma nova solicitação de payout (pagamento de saída).

**Request Body:**

```json
{
  "client_id": "uuid",
  "amount": 5000,
  "pix_key": "email@exemplo.com",
  "pix_key_type": "EMAIL",
  "description": "Pagamento fornecedor"
}
```

### GET `/api/v1/payouts/:id`

Retorna os detalhes de um payout.

### POST `/api/v1/payouts/:id/approve`

Aprova um payout pendente para processamento.

### POST `/api/v1/payouts/:id/reject`

Rejeita um payout pendente.

---

## Ledger

### GET `/api/v1/clients/:clientId/balance`

Retorna o saldo atual de um cliente.

**Response (200):**

```json
{
  "success": true,
  "data": {
    "available": 100000,
    "pending": 50000,
    "total": 150000
  }
}
```

Os valores são em centavos.

### GET `/api/v1/clients/:clientId/statement`

Retorna o extrato de movimentações de um cliente.

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `page` | number | Página |
| `limit` | number | Itens por página |

---

## Dashboard

### GET `/api/v1/dashboard/stats`

Retorna as estatísticas gerais do sistema para o painel administrativo.

**Response (200):**

```json
{
  "success": true,
  "data": {
    "clients": { "total": 5, "active": 5, "pending_kyc": 0 },
    "charges": { "total": 8, "total_amount": 405000 },
    "payouts": { "total": 0, "total_amount": 0 },
    "recent_charges": [...],
    "recent_payouts": [...]
  }
}
```

---

## Auditoria

### GET `/api/v1/audit`

Lista os registros de auditoria (log de ações administrativas).

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `action` | string | Filtrar por tipo de ação |
| `resource_type` | string | Filtrar por tipo de recurso |
| `page` | number | Página |
| `limit` | number | Itens por página |

---

## Padrão de Resposta

Todas as respostas da API seguem o padrão abaixo:

**Sucesso:**

```json
{
  "success": true,
  "data": { ... }
}
```

**Erro:**

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Descrição do erro"
  }
}
```

| Código HTTP | Significado |
|---|---|
| 200 | Sucesso |
| 201 | Recurso criado |
| 400 | Dados inválidos na requisição |
| 401 | Não autenticado |
| 403 | Sem permissão |
| 404 | Recurso não encontrado |
| 409 | Conflito (ex: idempotência) |
| 429 | Rate limit excedido |
| 500 | Erro interno do servidor |
