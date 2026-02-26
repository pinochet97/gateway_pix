<div align="center">

# Vortex Pay

**Infraestrutura Pix completa para sua empresa, pronta para produção.**

---

[![Deploy Backend](https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://vortexpay-api.onrender.com)
[![Deploy Frontend](https://img.shields.io/badge/Frontend-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vortexpay-admin.vercel.app)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

<br/>

Uma plataforma de pagamentos instantâneos construída do zero, com **13 módulos** cobrindo todo o ciclo de vida de uma operação Pix: onboarding de clientes, cobranças, pagamentos, ledger contábil, conciliação, antifraude e painéis de gestão.

[**Acessar Painel Admin**](https://vortexpay-admin.vercel.app) · [**Portal do Cliente**](https://vortexpay-portal.vercel.app) · [**Documentação da API**](https://vortexpay-api.onrender.com/docs)

</div>

---

## Live Demo

A plataforma completa está 100% funcional e online, com deploy automático via GitHub Actions, Vercel e Render.

| Serviço | URL | Status |
|---|---|---|
| **Landing Page** | [vortexpay-site.vercel.app](https://vortexpay-site.vercel.app) | ✅ Ativo |
| **Admin Panel** | [vortexpay-admin.vercel.app](https://vortexpay-admin.vercel.app) | ✅ Ativo |
| **Client Portal** | [vortexpay-portal.vercel.app](https://vortexpay-portal.vercel.app) | ✅ Ativo |
| **API Backend** | [vortexpay-api.onrender.com](https://vortexpay-api.onrender.com) | ✅ Ativo |
| **API Health** | [vortexpay-api.onrender.com/health](https://vortexpay-api.onrender.com/health) | ✅ Healthy |
| **API Docs (Swagger)** | [vortexpay-api.onrender.com/docs](https://vortexpay-api.onrender.com/docs) | ✅ Ativo |

**Credenciais de Admin:**
- **Email:** `admin@vortexpay.com`
- **Senha:** `VortexPay@2026!`

**Credenciais do Portal do Cliente (Demo):**
- **Email:** `demo@vortexpay.com`
- **API Key:** `demo-key`

> **Nota:** O backend no plano gratuito do Render "hiberna" após 15 minutos de inatividade. O primeiro login pode levar ~50 segundos para reativar a instância.

---

## Arquitetura

O projeto é um monorepo gerenciado com `npm workspaces`, contendo 4 aplicações independentes:

- **`apps/backend`**: API REST em Node.js, Express e TypeScript.
- **`apps/admin-frontend`**: Painel de administração em React, Vite e TailwindCSS.
- **`apps/client-portal`**: Portal do cliente premium com dashboard, cobranças, payouts, extrato e configurações (React).
- **`apps/landing-page`**: Landing page estática em HTML/CSS.

```
┌──────────────────┐   ┌──────────────────┐   ┌──────────────────┐
│   Landing Page   │   │   Admin Panel    │   │   Client Portal  │
│ (Vercel, static) │   │ (Vercel, React)  │   │ (Vercel, React)  │
└────────┬─────────┘   └────────┬─────────┘   └────────┬─────────┘
         │                      │                      │
         │                      └─────────┐    ┌───────┘
         │                                │    │
         │                      ┌─────────▼────▼─────────┐
         │                      │      BACKEND API       │
         │                      │ (Render, Node.js)      │
         │                      └─────────┬──────────────┘
         │                                │
┌────────▼────────┐           ┌───────────▼───────────┐
│   Marketing     │           │     PostgreSQL 15       │
│   (Público)     │           │      (Render DB)        │
└─────────────────┘           └─────────────────────────┘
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
| **Pino** | 9.x | Logging estruturado (JSON) |
| **bcrypt** | 2.x | Hash de senhas |
| **jsonwebtoken** | 9.x | Autenticação JWT |
| **helmet** | 7.x | Headers de segurança HTTP |
| **express-rate-limit** | 7.x | Rate limiting |
| **Jest** | 29.x | Testes unitários e integração |

### Frontend (Admin, Client, Landing)

| Tecnologia | Versão | Função |
|---|---|---|
| **React** | 18 | Biblioteca de UI |
| **Vite** | 5.x | Build tool e dev server |
| **TypeScript** | 5.x | Tipagem estática |
| **TailwindCSS** | 3.x | Framework CSS utility-first |
| **React Router** | 6.x | Roteamento SPA |
| **Axios** | 1.x | Cliente HTTP |

### Infraestrutura & Deploy

| Tecnologia | Função |
|---|---|
| **Docker** | Containerização |
| **Docker Compose** | Orquestração local |
| **GitHub Actions** | CI/CD |
| **Vercel** | Deploy de frontends |
| **Render** | Deploy de backend e banco de dados |

---

## Setup e Deploy

O deploy é 100% automatizado. Qualquer push na branch `master` dispara o CI/CD no GitHub Actions, Vercel e Render.

### Pré-requisitos

- Conta no [GitHub](https://github.com/)
- Conta na [Vercel](https://vercel.com/) (conectada ao GitHub)
- Conta no [Render](https://render.com/) (conectada ao GitHub)

### Guia de Deploy

O guia completo e detalhado para fazer o deploy da plataforma do zero está em [**DEPLOY.md**](DEPLOY.md).

### Setup Local (Opcional)

1.  **Clone o repositório:**
    ```bash
    git clone https://github.com/pinochet97/pix-platform.git
    cd pix-platform
    ```

2.  **Instale as dependências (raiz do monorepo):**
    ```bash
    npm install
    ```

3.  **Configure as variáveis de ambiente:**
    ```bash
    cp apps/backend/.env.example apps/backend/.env
    ```

4.  **Inicie os serviços (requer Docker):**
    ```bash
    docker-compose up --build -d
    ```

5.  **Acesse os serviços:**
    - **Painel Admin:** [http://localhost:5173](http://localhost:5173)
    - **API Backend:** [http://localhost:3000](http://localhost:3000)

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

## Portal do Cliente

O portal do cliente foi redesenhado com padrão fintech premium, oferecendo uma experiência superior de gestão financeira:

| Tela | Funcionalidades |
|---|---|
| **Dashboard** | Hero header com saudação, cards de saldo (disponível/pendente/total), métricas (cobranças, payouts, taxa de conversão), cobranças recentes e atividade recente |
| **Cobranças** | Listagem com busca e filtros por status, modal de criação de cobrança Pix, badges de status com cores, detalhes expandíveis |
| **Payouts** | Listagem com busca e filtros, criação de payout com validação de saldo, detalhes de transação |
| **Extrato** | Cards de saldo unificados, filtros por tipo/período, busca, exportação CSV, timeline de transações |
| **Chaves de API** | Criação e revogação de chaves, cópia com feedback, confirmação de revogação |
| **Webhooks** | Cadastro de endpoints com seleção de eventos, teste de webhook, exclusão com confirmação |
| **Configurações** | Informações da empresa, limites da conta, status de verificação KYC, preferências |

**Design System Premium:**
- Gradientes indigo/violet consistentes com a identidade Vortex Pay
- Skeleton loaders em todas as telas durante carregamento
- Empty states inteligentes com call-to-action contextual
- Toast notifications para feedback de ações
- Sidebar com seções organizadas e indicador de status do sistema
- Layout totalmente responsivo (desktop e mobile)

---

## Testes

O projeto inclui testes unitários e de integração para os componentes críticos do sistema.

```bash
# Executar todos os testes do backend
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
| Alta | Pix Provider Real | Integração com PSP real (ex: Gerencianet, Mercado Pago) |
| Média | Notificações | E-mail e push notifications para eventos |
| Média | Dashboard Analytics | Gráficos e métricas avançadas |
| Média | Multi-tenancy | Suporte a múltiplas organizações |
| Baixa | Webhooks Outgoing | Notificação de eventos para sistemas externos |

---

## Licença

Distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
