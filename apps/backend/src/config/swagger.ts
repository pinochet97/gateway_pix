import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Plataforma Pix — API Reference',
      version: '1.0.0',
      description: `
## Visão Geral

API REST da Plataforma Pix para processamento de pagamentos instantâneos via Pix.

Esta documentação cobre todos os endpoints disponíveis para integração, incluindo:
- **Autenticação** — Login e gerenciamento de sessão admin
- **Clientes** — Cadastro, consulta e gestão de KYC
- **Cobranças** — Criação e gerenciamento de cobranças Pix
- **Payouts** — Pagamentos de saída via Pix
- **Ledger** — Consulta de saldos e extratos
- **Auditoria** — Log de ações administrativas

### Autenticação
Todos os endpoints protegidos requerem um token JWT no header:
\`\`\`
Authorization: Bearer <token>
\`\`\`

### Valores Monetários
Todos os valores monetários são expressos em **centavos** (inteiros). Exemplo: R$ 100,00 = 10000.
      `,
      contact: {
        name: 'Suporte Plataforma Pix',
        email: 'suporte@pixplatform.com',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor de Desenvolvimento',
      },
      {
        url: 'https://api.pixplatform.com',
        description: 'Servidor de Produção',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Token JWT obtido via POST /api/v1/auth/login',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', example: 'VALIDATION_ERROR' },
                message: { type: 'string', example: 'Dados inválidos na requisição' },
              },
            },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'admin@pixplatform.com' },
            password: { type: 'string', example: 'Admin@123456' },
          },
        },
        LoginResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
                admin: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', format: 'uuid' },
                    email: { type: 'string' },
                    name: { type: 'string' },
                    role: { type: 'string' },
                  },
                },
              },
            },
          },
        },
        Client: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            type: { type: 'string', enum: ['PF', 'PJ'] },
            name: { type: 'string', example: 'João Silva' },
            email: { type: 'string', format: 'email' },
            document: { type: 'string', example: '123.456.789-00' },
            phone: { type: 'string', example: '+5511999999999' },
            trading_name: { type: 'string', nullable: true },
            status: { type: 'string', enum: ['PENDING', 'ACTIVE', 'BLOCKED', 'SUSPENDED'] },
            kyc_status: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED'] },
            kyc_level: { type: 'string', enum: ['N1', 'N2', 'N3'] },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        CreateClientRequest: {
          type: 'object',
          required: ['type', 'name', 'email', 'document', 'phone'],
          properties: {
            type: { type: 'string', enum: ['PF', 'PJ'], example: 'PF' },
            name: { type: 'string', example: 'João Silva' },
            email: { type: 'string', format: 'email', example: 'joao@email.com' },
            document: { type: 'string', example: '123.456.789-00' },
            phone: { type: 'string', example: '+5511999999999' },
            trading_name: { type: 'string', example: 'Empresa LTDA', description: 'Obrigatório para PJ' },
          },
        },
        Charge: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            client_id: { type: 'string', format: 'uuid' },
            amount: { type: 'integer', example: 10000, description: 'Valor em centavos' },
            status: { type: 'string', enum: ['CREATED', 'PAID', 'EXPIRED', 'CANCELLED'] },
            description: { type: 'string' },
            idempotency_key: { type: 'string' },
            pix_key: { type: 'string' },
            qr_code: { type: 'string' },
            paid_at: { type: 'string', format: 'date-time', nullable: true },
            expires_at: { type: 'string', format: 'date-time' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        CreateChargeRequest: {
          type: 'object',
          required: ['client_id', 'amount', 'description', 'idempotency_key'],
          properties: {
            client_id: { type: 'string', format: 'uuid' },
            amount: { type: 'integer', example: 10000, description: 'Valor em centavos (R$ 100,00 = 10000)' },
            description: { type: 'string', example: 'Pagamento de serviço' },
            idempotency_key: { type: 'string', example: 'unique-key-123' },
          },
        },
        Payout: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            client_id: { type: 'string', format: 'uuid' },
            amount: { type: 'integer', example: 5000 },
            status: { type: 'string', enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] },
            pix_key: { type: 'string' },
            pix_key_type: { type: 'string', enum: ['CPF', 'CNPJ', 'EMAIL', 'PHONE', 'EVP'] },
            description: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        CreatePayoutRequest: {
          type: 'object',
          required: ['client_id', 'amount', 'pix_key', 'pix_key_type'],
          properties: {
            client_id: { type: 'string', format: 'uuid' },
            amount: { type: 'integer', example: 5000 },
            pix_key: { type: 'string', example: 'email@exemplo.com' },
            pix_key_type: { type: 'string', enum: ['CPF', 'CNPJ', 'EMAIL', 'PHONE', 'EVP'] },
            description: { type: 'string', example: 'Pagamento fornecedor' },
          },
        },
        Balance: {
          type: 'object',
          properties: {
            available: { type: 'integer', description: 'Saldo disponível em centavos' },
            pending: { type: 'integer', description: 'Saldo pendente em centavos' },
            total: { type: 'integer', description: 'Saldo total em centavos' },
          },
        },
        HealthCheck: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'healthy' },
            version: { type: 'string', example: '1.0.0' },
            uptime: { type: 'number' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    tags: [
      { name: 'Health', description: 'Verificação de saúde do sistema' },
      { name: 'Auth', description: 'Autenticação e gerenciamento de sessão' },
      { name: 'Clients', description: 'Gerenciamento de clientes PF e PJ' },
      { name: 'Charges', description: 'Cobranças Pix' },
      { name: 'Payouts', description: 'Pagamentos de saída via Pix' },
      { name: 'Ledger', description: 'Saldos e extratos' },
      { name: 'Dashboard', description: 'Estatísticas do sistema' },
      { name: 'Audit', description: 'Log de auditoria' },
    ],
  },
  apis: ['./src/http/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
