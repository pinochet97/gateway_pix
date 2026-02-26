# Vortex Pay

**Infraestrutura Pix completa para sua empresa, pronta para produção.**

---

<div align="center">

[![Backend CI/CD](https://img.shields.io/github/actions/workflow/status/pinochet97/pix-platform/backend.yml?label=Backend&style=for-the-badge)](https://github.com/pinochet97/pix-platform/actions)
[![Frontend CI/CD](https://img.shields.io/github/actions/workflow/status/pinochet97/pix-platform/frontend.yml?label=Frontend&style=for-the-badge)](https://github.com/pinochet97/pix-platform/actions)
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

> **Nota:** O backend no plano gratuito do Render "hiberna" após 15 minutos de inatividade. O primeiro login pode levar ~50 segundos para reativar a instância.

---

## Arquitetura

O projeto é um monorepo gerenciado com `npm workspaces`, contendo 4 aplicações independentes:

- **`apps/backend`**: API REST em Node.js, Express e TypeScript.
- **`apps/admin-frontend`**: Painel de administração em React, Vite e TailwindCSS.
- **`apps/client-portal`**: Portal do cliente para consulta de cobranças (React).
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

## Licença

Distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
