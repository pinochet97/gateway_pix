# Fluxo do Produto e Função de Cada Interface

Vamos esclarecer quem são os usuários e qual o papel de cada componente da plataforma Vortex Pay. Existem três grupos de usuários e três interfaces principais.

---

## 1. Os Três Tipos de Usuários

| # | Usuário | Quem é? | Objetivo |
|---|---|---|---|
| 1 | **Cliente Final (Pagador)** | Uma pessoa ou empresa comum | Pagar por um produto ou serviço via Pix. |
| 2 | **Empresa Cliente Vortex** | Uma empresa que contrata a Vortex Pay | Receber pagamentos Pix de seus clientes de forma automatizada. |
| 3 | **Admin Vortex** | Você e sua equipe | Operar, monitorar e dar suporte à plataforma Vortex Pay. |


## 2. As Três Interfaces e Suas Funções

Cada interface serve a um público e a um propósito específico.

### a) Landing Page

*   **Quem usa:** Visitantes, potenciais **Empresas Clientes**.
*   **Função:** **Atrair e Converter.** É a vitrine do seu negócio. O objetivo é apresentar a Vortex Pay, explicar seus benefícios, mostrar os preços e convencer a empresa a se cadastrar ou entrar em contato.
*   **Fluxo:** Um desenvolvedor ou CTO de uma empresa encontra sua Landing Page, entende o que você oferece e decide se cadastrar para usar a API.

### b) Painel de Administração (o que já construímos)

*   **Quem usa:** **Admin Vortex** (você e sua equipe).
*   **Função:** **Operação e Suporte.** É o centro de controle total da plataforma. Daqui você monitora a saúde do sistema, visualiza TODAS as transações de TODOS os clientes, aprova cadastros (KYC), gerencia limites, soluciona problemas e tem uma visão geral do negócio.
*   **Fluxo:** Você faz login diariamente para ver o volume de transações, checar se há alertas de fraude, aprovar novos clientes que se cadastraram e dar suporte caso alguma empresa cliente tenha um problema.

### c) Portal do Cliente (ainda não redesenhado)

*   **Quem usa:** A **Empresa Cliente Vortex** (desenvolvedores e operadores financeiros dela).
*   **Função:** **Autosserviço para o Cliente.** É a área logada que seu cliente usa para gerenciar a própria operação. Ele não vê os dados de outros clientes, apenas os seus.
*   **Fluxo:** O operador financeiro da empresa cliente faz login para ver o extrato, conferir o saldo e ver as cobranças pagas. O desenvolvedor da empresa cliente acessa para pegar as chaves de API, configurar webhooks e ver os logs de requisições.

---

## 3. Fluxograma do Pagamento (Passo a Passo)

Vamos simular uma transação completa:

1.  **A Empresa Cliente (ex: uma loja online) contrata a Vortex Pay.** O desenvolvedor da loja usa a **Landing Page** para se cadastrar e pegar as credenciais da API no **Portal do Cliente**.

2.  **Um Cliente Final (ex: João) compra um produto na loja.** No checkout, a loja usa a **API da Vortex Pay** para gerar uma cobrança Pix de R$ 100,00.

3.  **A Vortex Pay (seu backend) recebe a chamada**, registra a cobrança no banco de dados e retorna um QR Code para a loja, que o exibe para o João.

4.  **João abre o app do banco dele e paga o QR Code.** O dinheiro vai para o **PSP** (Celcoin, etc.) com o qual a Vortex Pay tem parceria.

5.  **O PSP confirma o pagamento e notifica a Vortex Pay** via webhook.

6.  **A Vortex Pay recebe a confirmação:**
    *   Atualiza o status da cobrança para "PAGA".
    *   Credita R$ 100,00 no ledger da loja (saldo pendente).
    *   Dispara um webhook para notificar a loja que o pagamento foi recebido.
    *   Atualiza os dados no **Painel de Administração** (você vê a transação acontecer).
    *   Atualiza os dados no **Portal do Cliente** (a loja vê a transação acontecer).

7.  **A loja online recebe o webhook da Vortex Pay** e libera o produto para o João.

Espero que isso deixe o fluxo e as responsabilidades de cada parte bem claros! Agora, vou começar o redesign para adicionar mais personalidade e cor à interface.
