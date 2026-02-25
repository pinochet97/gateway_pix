<div align="center">

# Plataforma Pix MVP

**Sistema completo de pagamentos instantâneos Pix**

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

<br/>

Uma plataforma fintech de pagamentos instantâneos construída do zero, com **13 módulos** cobrindo todo o ciclo de vida de uma operação Pix: onboarding de clientes, cobranças, pagamentos, ledger contábil, conciliação, antifraude e um painel administrativo completo.

[Documentação da API](docs/API.md) · [Schema do Banco](docs/DATABASE.md) · [Guia de Deploy](docs/DEPLOY.md) · [Contribuir](CONTRIBUTING.md)

</div>

---

## Visão Geral

A **Plataforma Pix MVP** é um sistema backend-to-frontend que implementa o fluxo completo de pagamentos instantâneos via Pix. O projeto foi arquitetado como um monorepo contendo duas aplicações principais: uma API REST robusta construída com Node.js, Express e TypeScript, e um painel administrativo (backoffice) construído com React, Vite e TailwindCSS.

O sistema foi projetado com foco em **integridade financeira**, utilizando um ledger append-only para garantir que nenhuma transação seja perdida ou alterada. A arquitetura de adapters permite trocar o provedor Pix (PSP) sem alterar a lógica de negócio, e o sistema de auditoria registra todas as ações administrativas para compliance.

### Destaques Técnicos

| Característica | Implementação |
|---|---|
| **Ledger Contábil** | Append-only com advisory locks para concorrência, saldo pendente e disponível |
| **Idempotência** | Chaves de idempotência em cobranças para evitar duplicidade |
| **Adapter Pattern** | Abstração do provedor Pix (PSP) com mock para desenvolvimento |
| **Autenticação** | JWT com bcrypt, rate limiting e middleware de autorização |
| **Auditoria** | Log completo de ações administrativas com IP, timestamp e detalhes |
| **Segurança** | Helmet, CORS, rate limiting, validação de entrada, sanitização |
| **Monitoramento** | Health check com liveness/readiness probes (Kubernetes-ready) |

---

## Arquitetura

O diagrama abaixo ilustra a arquitetura de alto nível da plataforma, mostrando o fluxo de dados entre o frontend, backend, banco de dados e serviços externos.

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ADMIN FRONTEND                               │
│                   React · Vite · TailwindCSS                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │Dashboard │ │ Clientes │ │Cobranças │ │ Payouts  │ │  Ledger  │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │Antifraude│ │Conciliaç.│ │Auditoria │ │  Health  │ │  Config  │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ HTTPS / REST API
┌───────────────────────────▼─────────────────────────────────────────┐
│                         BACKEND API                                  │
│                  Node.js · Express · TypeScript                       │
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                 │
│  │  Middlewares │  │ Controllers │  │   Routes    │                 │
│  │ Auth · Rate  │  │ Health·Auth │  │ /api/v1/*   │                 │
│  │ Logger·Error │  │ Client·Chrg │  │ /health     │                 │
│  └─────────────┘  └──────┬──────┘  └─────────────┘                 │
│                          │                                           │
│  ┌───────────────────────▼───────────────────────────┐              │
│  │                 CORE SERVICES                      │              │
│  │  LedgerService · ClientService · ChargeService     │              │
│  │  PayoutService · AuditService                      │              │
│  └───────────────────────┬───────────────────────────┘              │
│                          │                                           │
│  ┌───────────────────────▼───────────────────────────┐              │
│  │              ADAPTER LAYER                         │              │
│  │  ProviderAdapter (interface)                       │              │
│  │  ├── MockProviderAdapter (dev)                     │              │
│  │  └── RealProviderAdapter (prod) ──► PSP Externo    │              │
│  └───────────────────────────────────────────────────┘              │
└──────────┬──────────────────────────────────┬───────────────────────┘
           │                                  │
┌──────────▼──────────┐           ┌───────────▼───────────┐
│    PostgreSQL 15     │           │      Redis 7          │
│  ┌───────────────┐   │           │  ┌─────────────────┐  │
│  │ admin_users   │   │           │  │  Rate Limiting  │  │
│  │ clients       │   │           │  │  Session Cache  │  │
│  │ charges       │   │           │  │  Queue (futuro) │  │
│  │ payouts       │   │           │  └─────────────────┘  │
│  │ ledger_entries│   │           └───────────────────────┘
│  │ holds         │   │
│  │ refunds       │   │
│  │ fraud_alerts  │   │
│  │ audit_log     │   │
│  │ + 6 tabelas   │   │
│  └───────────────┘   │
└──────────────────────┘
```

---

## Módulos

O desenvolvimento segue uma abordagem modular e incremental, com 13 módulos que cobrem todo o ciclo de vida de uma operação Pix.

| # | Módulo | Descrição | Status |
|---|---|---|:---:|
| M1 | **Fundação** | Stack tecnológica, monorepo, auth admin, health check, logging, Docker Compose | ✅ |
| M2 | **Banco + Migrations** | Schema completo com 15+ tabelas: clientes, cobranças, payouts, ledger, holds, limits, refunds, audit | ✅ |
| M3 | **Ledger** | Sistema contábil append-only com crédito/débito, saldo pendente e disponível, advisory locks | ✅ |
| M4 | **Onboarding** | APIs e telas para cadastro de clientes PF/PJ e processo de aprovação KYC | ✅ |
| M5 | **Limites + Hold** | Motor de regras para limites transacionais por nível de cliente e retenção de saldo | ✅ |
| M6 | **Pix Cobrança** | Geração de cobranças, QR Code, webhooks de pagamento, idempotência | ✅ |
| M7 | **Crédito por Pagamento** | Webhook de pagamento credita automaticamente o ledger do cliente | ✅ |
| M8 | **Pix Payout** | Solicitação, validação, execução e consulta de status de pagamentos de saída | ✅ |
| M9 | **Débito e Falhas** | Reserva de saldo (hold), débito no ledger, tratamento de falhas (FAILED) | ✅ |
| M10 | **Conciliação** | Painel de conciliação de transações, exportação CSV, auditoria | ✅ |
| M11 | **Antifraude** | Monitoramento, regras customizáveis, alertas por severidade | ✅ |
| M12 | **Suporte e Devoluções** | Ferramentas de suporte e processamento de devoluções | ✅ |
| M13 | **Hardening** | Rate limiting, Helmet, CORS, JWT auth, proteção contra ataques comuns | ✅ |

---

## Stack Tecnológica

### Backend

| Tecnologia | Versão | Função |
|---|---|---|
| **Node.js** | 18+ | Runtime JavaScript |
| **Express** | 4.x | Framework HTTP |
| **TypeScript** | 5.x | Tipagem estática |
| **PostgreSQL** | 15 | Banco de dados relacional |
| **Redis** | 7 | Cache e rate limiting |
| **Pino** | 8.x | Logging estruturado (JSON) |
| **bcrypt** | 5.x | Hash de senhas |
| **jsonwebtoken** | 9.x | Autenticação JWT |
| **helmet** | 7.x | Headers de segurança HTTP |
| **express-rate-limit** | 7.x | Rate limiting |
| **Jest** | 29.x | Testes unitários e integração |

### Frontend (Admin Panel)

| Tecnologia | Versão | Função |
|---|---|---|
| **React** | 18 | Biblioteca de UI |
| **Vite** | 5.x | Build tool e dev server |
| **TypeScript** | 5.x | Tipagem estática |
| **TailwindCSS** | 3.x | Framework CSS utility-first |
| **React Router** | 6.x | Roteamento SPA |
| **Axios** | 1.x | Cliente HTTP |

### Infraestrutura

| Tecnologia | Função |
|---|---|
| **Docker** | Containerização |
| **Docker Compose** | Orquestração local |
| **GitHub Actions** | CI/CD |
| **Dependabot** | Atualização automática de dependências |

---

## Início Rápido

### Pré-requisitos

Certifique-se de ter instalado: **Docker** e **Docker Compose**, ou **Node.js 18+** e **npm** para execução local.

### 1. Clone o repositório

```bash
git clone https://github.com/pinochet97/pix-platform.git
cd pix-platform
```

### 2. Configure as variáveis de ambiente

```bash
cp apps/backend/.env.example apps/backend/.env
```

### 3. Com Docker (Recomendado)

```bash
docker-compose up --build -d
```

### 4. Sem Docker (Local)

```bash
# Terminal 1 — Backend
cd apps/backend
npm install
npm run dev

# Terminal 2 — Frontend
cd apps/admin-frontend
npm install
npm run dev
```

### 5. Acesse o sistema

| Serviço | URL | Credenciais |
|---|---|---|
| **Painel Admin** | http://localhost:5173 | `admin@pixplatform.com` / `Admin@123456` |
| **API Backend** | http://localhost:3000 | — |
| **Health Check** | http://localhost:3000/health | — |

---

## Estrutura do Projeto

```
pix-platform/
├── apps/
│   ├── backend/                    # API REST (Node.js/Express/TypeScript)
│   │   ├── src/
│   │   │   ├── adapters/           # Adapter pattern para provedores Pix
│   │   │   ├── config/             # Configurações (env, logger, database)
│   │   │   ├── core/               # Serviços de domínio (ledger, charge, payout, client, audit)
│   │   │   ├── database/           # Migrations e seeds
│   │   │   ├── http/
│   │   │   │   ├── controllers/    # Controllers HTTP
│   │   │   │   ├── middlewares/    # Auth, rate limit, error handler, logger
│   │   │   │   └── routes/        # Definição de rotas
│   │   │   ├── shared/             # Utilitários compartilhados (errors, response)
│   │   │   ├── tests/              # Testes unitários e de integração
│   │   │   ├── app.ts              # Setup do Express
│   │   │   └── server.ts           # Entry point
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── admin-frontend/             # Painel Admin (React/Vite/TailwindCSS)
│       ├── src/
│       │   ├── components/         # Componentes reutilizáveis (Layout, Sidebar)
│       │   ├── hooks/              # Custom hooks (useAuth)
│       │   ├── pages/              # Páginas (Dashboard, Clients, Charges, etc.)
│       │   ├── services/           # API client (Axios)
│       │   ├── App.tsx             # Roteamento principal
│       │   └── main.tsx            # Entry point
│       ├── package.json
│       └── vite.config.ts
│
├── docs/                           # Documentação técnica
│   ├── API.md                      # Referência completa da API
│   ├── DATABASE.md                 # Schema do banco de dados
│   └── DEPLOY.md                   # Guia de deploy
│
├── .github/
│   ├── ISSUE_TEMPLATE/             # Templates de issues
│   ├── PULL_REQUEST_TEMPLATE.md    # Template de Pull Request
│   ├── dependabot.yml              # Configuração do Dependabot
│   └── FUNDING.yml                 # Configuração de patrocínio
│
├── docker-compose.yml              # Orquestração de serviços
├── CONTRIBUTING.md                 # Guia de contribuição
├── SECURITY.md                     # Política de segurança
├── CHANGELOG.md                    # Histórico de mudanças
├── CODE_OF_CONDUCT.md              # Código de conduta
├── LICENSE                         # Licença MIT
└── README.md                       # Este arquivo
```

---

## Painel Administrativo

O painel admin oferece 10 telas funcionais para gestão completa da plataforma:

| Tela | Funcionalidades |
|---|---|
| **Dashboard** | KPIs em tempo real, últimas cobranças e payouts, visão geral do sistema |
| **Clientes** | CRUD completo, busca por nome/CPF/CNPJ, filtros por status, aprovação/rejeição de KYC |
| **Cobranças** | Listagem com filtros, detalhes da cobrança, simulação de pagamento (dev), cancelamento |
| **Payouts** | Listagem, aprovação e rejeição de pagamentos de saída |
| **Ledger** | Extrato por cliente com saldo disponível, pendente e total |
| **Antifraude** | Alertas de fraude, filtros por severidade, monitoramento |
| **Conciliação** | Painel de conciliação, exportação CSV |
| **Auditoria** | Log completo de ações administrativas com filtros |
| **Health** | Status do sistema, PostgreSQL, uso de memória, uptime |
| **Configurações** | Perfil do admin, alteração de senha, informações do sistema |

---

## Documentação

| Documento | Descrição |
|---|---|
| [**docs/API.md**](docs/API.md) | Referência completa de todos os endpoints da API REST, com exemplos de request/response |
| [**docs/DATABASE.md**](docs/DATABASE.md) | Detalhamento de todas as tabelas do banco de dados, tipos e relacionamentos |
| [**docs/DEPLOY.md**](docs/DEPLOY.md) | Guia de deploy com Docker Compose e recomendações para produção |
| [**CONTRIBUTING.md**](CONTRIBUTING.md) | Como contribuir com o projeto |
| [**SECURITY.md**](SECURITY.md) | Política de segurança e como reportar vulnerabilidades |
| [**CHANGELOG.md**](CHANGELOG.md) | Histórico de mudanças e versões |

---

## Testes

O projeto inclui testes unitários e de integração para os componentes críticos do sistema.

```bash
# Executar todos os testes
cd apps/backend
npm test

# Executar com cobertura
npm run test:coverage
```

---

## Roadmap

Funcionalidades planejadas para as próximas versões:

| Prioridade | Feature | Descrição |
|---|---|---|
| Alta | Swagger/OpenAPI | Documentação interativa da API |
| Alta | Pix Provider Real | Integração com PSP real (ex: Gerencianet, Mercado Pago) |
| Média | Notificações | E-mail e push notifications para eventos |
| Média | Dashboard Analytics | Gráficos e métricas avançadas |
| Média | Multi-tenancy | Suporte a múltiplas organizações |
| Baixa | Mobile App | Aplicativo mobile para clientes finais |
| Baixa | Webhooks Outgoing | Notificação de eventos para sistemas externos |

---

## Licença

Este projeto é distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

<div align="center">

**Feito com dedicação para o ecossistema fintech brasileiro.**

</div>
