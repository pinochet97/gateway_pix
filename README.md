# Pix Platform MVP

Este repositório contém o código-fonte do MVP de uma plataforma Pix, construída como parte de um desafio de engenharia de software. O projeto inclui funcionalidades de Pix Cobrança, Pix Payout, ledger interno, antifraude básico e um backoffice para operações.

## Arquitetura e Estrutura

O projeto é um monorepo gerenciado com `npm workspaces` (implicitamente) e `docker-compose` para orquestração de serviços. Ele é dividido em duas aplicações principais:

- `apps/backend`: A API central construída com Node.js, Express e TypeScript. Responsável por toda a lógica de negócio, comunicação com o provedor Pix, gerenciamento do ledger e exposição dos endpoints para o frontend.
- `apps/admin-frontend`: O painel de administração (backoffice) construído com React, Vite e TypeScript. Consome a API do backend para fornecer as interfaces de operação e suporte.

### Stack de Tecnologia

| Componente         | Tecnologia                                  |
| ------------------ | ------------------------------------------- |
| **Backend**        | Node.js, Express, TypeScript, PostgreSQL, Redis |
| **Frontend Admin** | React, Vite, TypeScript, TailwindCSS        |
| **Testes**         | Jest, Supertest                             |
| **Containerização**| Docker, Docker-Compose                      |

## Como Executar o Projeto

**Pré-requisitos:**
- Docker e Docker-Compose (ou `docker compose` v2)
- Node.js >= 18
- `npm`

### 1. Usando Docker (Recomendado)

O Docker Compose orquestra todos os serviços necessários (backend, banco de dados, redis). O frontend é servido pelo backend em um ambiente de produção simulado.

```bash
# 1. Construir e iniciar os contêineres em background
docker-compose up --build -d

# 2. Acompanhar os logs (opcional)
docker-compose logs -f

# 3. Parar os contêineres
docker-compose down
```

Após iniciar, a aplicação estará disponível em:
- **Backend API**: `http://localhost:3000`
- **Admin Frontend**: `http://localhost:5173` (se executado localmente) ou servido pelo backend.

### 2. Executando Localmente (Desenvolvimento)

É possível executar cada aplicação separadamente para um desenvolvimento mais ágil.

**Primeiro, inicie os serviços de dependência:**

```bash
# Iniciar PostgreSQL e Redis via Docker
docker-compose up -d postgres redis
```

**Em um terminal, inicie o Backend:**

```bash
# Navegar para a pasta do backend
cd apps/backend

# Instalar dependências
npm install

# Iniciar o servidor de desenvolvimento (com hot-reload)
npm run dev
```

**Em outro terminal, inicie o Frontend Admin:**

```bash
# Navegar para a pasta do frontend
cd apps/admin-frontend

# Instalar dependências
npm install

# Iniciar o servidor de desenvolvimento Vite
npm run dev
```

O painel de administração estará disponível em `http://localhost:5173` e fará proxy das chamadas de API para o backend na porta `3000`.

## Módulos do Projeto

O desenvolvimento é dividido em 13 módulos sequenciais, garantindo uma construção incremental e validada. A conclusão de cada módulo representa um marco no projeto.

- **M1: Fundação** ✅
- M2: Banco + Migrations
- M3: Ledger
- M4: Onboarding
- M5: Limites+Hold
- M6: Pix Cobrança
- M7: Crédito por Pagamento
- M8: Pix Payout
- M9: Débito e Falhas
- M10: Conciliação
- M11: Antifraude
- M12: Suporte e Devoluções
- M13: Hardening
