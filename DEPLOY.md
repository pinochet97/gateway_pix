# Guia de Deploy — Vortex Pay

Este documento fornece um guia passo a passo para fazer o deploy da plataforma Vortex Pay em ambiente de produção usando Render e Vercel, ambos com planos gratuitos.

O deploy é feito conectando seu repositório do GitHub a essas plataformas, que cuidarão do build e da publicação automaticamente.

**Plataformas:**
- **Backend (API) e Banco de Dados (PostgreSQL):** [Render](https://render.com/)
- **Frontends (Admin, Client Portal, Landing Page):** [Vercel](https://vercel.com/)

---

## 1. Deploy do Backend e Banco de Dados no Render

O Render usará o arquivo `render.yaml` na raiz do projeto para configurar todos os serviços automaticamente. É um processo de "um clique".

**Passos:**

1.  **Crie uma conta no Render:** Acesse [render.com](https://render.com/) e crie uma conta (pode usar sua conta do GitHub).

2.  **Crie um novo Blueprint:**
    *   No dashboard do Render, vá para a seção **Blueprints**.
    *   Clique em **New Blueprint Instance**.
    *   Conecte seu repositório `pix-platform`.
    *   O Render detectará o `render.yaml` e mostrará os serviços a serem criados (`vortexpay-api` e `vortexpay-db`).

3.  **Configure as Variáveis de Ambiente:**
    *   O Render pedirá para você preencher as variáveis de ambiente que não possuem um valor padrão (as que marcamos com `sync: false`).
    *   Você precisará definir:
        *   `ADMIN_PASSWORD`: Crie uma senha forte para o usuário administrador. Ex: `VortexPay@2026!`
        *   `CORS_ORIGIN`: Cole as URLs que a Vercel gerará para os frontends (você fará isso no passo 2). Por enquanto, pode deixar em `*` ou preencher depois.

4.  **Clique em "Apply"** para iniciar o deploy.

O Render irá instalar as dependências, fazer o build do backend e iniciar o servidor. O banco de dados também será provisionado. Ao final, você terá a URL da sua API, algo como `https://vortexpay-api.onrender.com`.

---

## 2. Deploy dos Frontends na Vercel

Você criará três projetos separados na Vercel, um para cada frontend.

**Passos:**

1.  **Crie uma conta na Vercel:** Acesse [vercel.com](https://vercel.com/) e crie uma conta (pode usar sua conta do GitHub).

2.  **Importe o primeiro projeto (Admin Panel):**
    *   No dashboard da Vercel, clique em **Add New...** > **Project**.
    *   Selecione o repositório `pix-platform`.
    *   A Vercel detectará que é um monorepo. Em **Root Directory**, selecione `apps/admin-frontend`.
    *   A Vercel deve detectar automaticamente que é um projeto Vite. As configurações de build (`npm run build`) e o diretório de saída (`dist`) já estarão corretas.
    *   Expanda a seção **Environment Variables** e adicione a seguinte variável:
        *   `VITE_API_URL`: Cole a URL da sua API do Render, incluindo o prefixo `/api/v1`. Exemplo: `https://vortexpay-api.onrender.com/api/v1`.
    *   Clique em **Deploy**.

3.  **Repita para o Client Portal e Landing Page:**
    *   **Client Portal:**
        *   **Root Directory:** `apps/client-portal`
        *   **Environment Variable:** `VITE_API_URL` (a mesma URL da API do Render).
    *   **Landing Page:**
        *   **Root Directory:** `apps/landing-page`
        *   Não precisa de variáveis de ambiente.

4.  **Atualize o CORS no Render:**
    *   Após o deploy na Vercel, você terá as URLs dos seus frontends.
    *   Volte ao dashboard do Render, vá para o serviço `vortexpay-api`, na seção **Environment**.
    *   Atualize a variável `CORS_ORIGIN` com as URLs da Vercel, separadas por vírgula:
        `https://vortexpay-admin.vercel.app,https://vortexpay-portal.vercel.app,https://vortexpay-site.vercel.app`

---

## Conclusão

Após seguir esses passos, sua plataforma Vortex Pay estará totalmente funcional e online, com deploy automatizado a cada `git push` para a branch `master`.

- **Backend:** `https://vortexpay-api.onrender.com`
- **Admin:** `https://vortexpay-admin.vercel.app`
- **Portal:** `https://vortexpay-portal.vercel.app`
- **Site:** `https://vortexpay-site.vercel.app`

Lembre-se de guardar a senha do administrador em um local seguro.


---

## Credenciais de Demonstração

Após o deploy, você pode usar as seguintes credenciais para testar a plataforma:

- **Painel do Administrador:**
  - **URL:** `https://vortexpay-admin.vercel.app`
  - **Email:** `admin@vortexpay.com`
  - **Senha:** A que você definiu na variável `ADMIN_PASSWORD` no Render.

- **Portal do Cliente (Demo):**
  - **URL:** `https://vortexpay-portal.vercel.app`
  - **Email:** `demo@vortexpay.com`
  - **API Key:** `demo-key`
