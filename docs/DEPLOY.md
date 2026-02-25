# Guia de Deploy

Este documento descreve como fazer o deploy da Plataforma Pix em diferentes ambientes.

---

## Deploy com Docker Compose (Recomendado)

O Docker Compose é a forma mais simples de subir todos os serviços necessários. O arquivo `docker-compose.yml` na raiz do projeto orquestra o backend, o PostgreSQL e o Redis.

```bash
# 1. Clone o repositório
git clone https://github.com/pinochet97/pix-platform.git
cd pix-platform

# 2. Configure as variáveis de ambiente
cp apps/backend/.env.example apps/backend/.env
# Edite o arquivo .env com as suas configurações

# 3. Suba os serviços
docker-compose up --build -d

# 4. Verifique se está rodando
curl http://localhost:3000/health
```

---

## Variáveis de Ambiente

A tabela abaixo descreve todas as variáveis de ambiente disponíveis para configuração do backend.

| Variável | Padrão | Descrição |
|---|---|---|
| `NODE_ENV` | `development` | Ambiente de execução (development, production, test) |
| `PORT` | `3000` | Porta do servidor HTTP |
| `DATABASE_URL` | `postgresql://pixadmin:pixadmin123@localhost:5432/pixplatform` | URL de conexão com o PostgreSQL |
| `DB_HOST` | `localhost` | Host do banco de dados |
| `DB_PORT` | `5432` | Porta do banco de dados |
| `DB_NAME` | `pixplatform` | Nome do banco de dados |
| `DB_USER` | `pixadmin` | Usuário do banco de dados |
| `DB_PASSWORD` | `pixadmin123` | Senha do banco de dados |
| `REDIS_URL` | `redis://localhost:6379` | URL de conexão com o Redis |
| `JWT_SECRET` | (gerado) | Chave secreta para assinatura de tokens JWT |
| `JWT_EXPIRES_IN` | `24h` | Tempo de expiração do token JWT |
| `ADMIN_EMAIL` | `admin@pixplatform.com` | E-mail do administrador padrão |
| `ADMIN_PASSWORD` | `Admin@123456` | Senha do administrador padrão |
| `LOG_LEVEL` | `info` | Nível de log (debug, info, warn, error) |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Janela de rate limiting em milissegundos (15 min) |
| `RATE_LIMIT_MAX_REQUESTS` | `100` | Número máximo de requisições por janela |

---

## Deploy em Produção

Para um deploy em produção, as seguintes recomendações devem ser seguidas:

1. **Altere todas as senhas padrão**, incluindo `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_PASSWORD`.
2. **Use HTTPS** com um proxy reverso (Nginx, Traefik ou Caddy) na frente do backend.
3. **Configure backups automáticos** do PostgreSQL.
4. **Habilite o modo de produção** com `NODE_ENV=production`.
5. **Use um serviço gerenciado** para PostgreSQL e Redis quando possível (ex: AWS RDS, ElastiCache).
6. **Configure monitoramento** com Prometheus, Grafana ou similar.
7. **Habilite o Dependabot** no GitHub para manter as dependências atualizadas.

---

## Estrutura de Portas

| Serviço | Porta | Descrição |
|---|---|---|
| Backend API | 3000 | API REST principal |
| Frontend Admin | 5173 | Painel administrativo (dev) |
| PostgreSQL | 5432 | Banco de dados |
| Redis | 6379 | Cache e filas |
