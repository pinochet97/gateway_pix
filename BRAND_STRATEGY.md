# Avaliação Estratégica: Produto, UX, UI e Marca

**Papel assumido:** Head de Produto + UX Lead + Brand Strategist
**Data:** 25 de fevereiro de 2026
**Objetivo:** Elevar o produto ao padrão de apresentação para board executivo ou cliente enterprise.

---

## 1. Diagnóstico do Estado Atual

### 1.1 Pontos Fortes (o que funciona)

A base técnica é genuinamente sólida. O backend com ledger append-only, advisory locks e idempotência demonstra maturidade de engenharia. O painel admin é funcional, com 10 telas operacionais, gráficos e dark mode. A landing page tem estrutura profissional com seções de features, pricing e API preview. Esses são ativos reais.

### 1.2 Pontos Fracos e Riscos Críticos

A avaliação abaixo foi feita com o rigor de quem apresentaria este produto a um board de investidores ou a um CTO de uma empresa enterprise.

| Categoria | Problema | Severidade | Impacto |
|---|---|---|---|
| **Identidade** | Nome "Pix Platform" é descritivo e genérico. Não cria diferenciação, não é registrável como marca, e confunde com o próprio Pix do BACEN. | Crítica | Inviabiliza posicionamento de mercado |
| **Logo** | Ícone de raio (⚡) é um emoji, não um logo. Transmite amadorismo em qualquer apresentação formal. | Crítica | Destrói credibilidade instantaneamente |
| **Dados falsos** | Dashboard exibe trends hardcoded (+12%, +8.2%) e gráficos com `Math.random()`. Um board ou cliente técnico percebe isso em segundos. | Crítica | Quebra confiança irreversivelmente |
| **Tom de voz** | Mistura emoji casual (👋) com linguagem técnica. Sem consistência. | Alta | Confunde o posicionamento |
| **Hierarquia visual** | Sidebar escura com gradiente verde/teal contrasta agressivamente com conteúdo branco. Não há sistema de design coerente. | Alta | Fadiga visual, sensação de "colagem" |
| **Empty states** | Telas vazias mostram apenas texto sem call-to-action ou ilustração. | Média | Experiência fria e sem orientação |
| **Badges** | Status badges (PAID, ACTIVE, APPROVED) são muito pequenos e com cores saturadas demais. | Média | Dificuldade de leitura rápida |
| **Sidebar** | Labels "ADMIN CONSOLE" e "MENU PRINCIPAL" em caps lock. Agressivo e desnecessário. | Média | Ruído visual |
| **Tabelas** | IDs truncados (e9440155...) sem botão de copiar. Colunas sem ordenação. | Média | Ineficiência operacional |
| **Landing page** | Emojis como ícones de features (📥, 📤, 📒). Profissional usa ícones vetoriais. | Alta | Percepção de produto amador |

### 1.3 Veredicto

> O produto tem **engenharia de nível A** e **apresentação de nível C**. A distância entre a qualidade técnica e a percepção visual é o maior risco. Um investidor ou cliente enterprise julgará o produto pela aparência antes de avaliar a arquitetura.

---

## 2. Proposta de Nome e Marca

### 2.1 Critérios para o Nome

Um nome de fintech B2B precisa ser: curto (2-3 sílabas), memorável, pronunciável em português e inglês, registrável como domínio e marca, e transmitir velocidade, confiança e modernidade sem usar a palavra "Pix" diretamente (para evitar confusão com o sistema do BACEN e problemas de marca registrada).

### 2.2 Nome Proposto: **Vortex Pay**

| Aspecto | Racional |
|---|---|
| **Significado** | Vortex evoca movimento circular, velocidade e força gravitacional — uma metáfora para o fluxo de dinheiro que converge para a plataforma. |
| **Sonoridade** | Duas sílabas fortes, consoantes duras (V, T, X) transmitem solidez e tecnologia. |
| **Internacionalização** | Funciona em português, inglês e espanhol sem adaptação. |
| **Diferenciação** | Não usa "Pix", "Pay", "Bank" ou "Fin" como prefixo — se destaca no mercado. |
| **Domínio** | `vortexpay.com` ou `vortex.pay` são viáveis. Alternativas: `getvortex.com`, `usevortex.com`. |
| **Marca registrada** | "Vortex" no contexto de pagamentos não tem conflito direto com marcas existentes no Brasil. |

**Alternativas consideradas e descartadas:**

| Nome | Motivo do descarte |
|---|---|
| FlowPix | Usa "Pix" — risco de marca registrada BACEN |
| Zetta | Já existe (Zetta Technologies) |
| Pulse Pay | Genérico demais, muitos resultados |
| Nexo | Já existe no mercado cripto |
| Lumen | Já usado pela Stellar (blockchain) |

### 2.3 Conceito do Logo

O logo da Vortex Pay deve ser um **símbolo geométrico abstrato** que represente o conceito de vortex (espiral convergente) de forma minimalista e sofisticada.

**Conceito:** Duas formas curvas que se entrelaçam formando um "V" implícito e um movimento circular. As curvas representam o fluxo de entrada (cobrança) e saída (payout) de dinheiro, convergindo no centro — o ledger.

**Especificações:**
- **Forma:** Símbolo geométrico + wordmark
- **Estilo:** Minimalista, linhas limpas, sem gradientes no logo principal (gradientes apenas em aplicações digitais)
- **Versões:** Logo completo (símbolo + wordmark), símbolo isolado (para favicon e ícones), wordmark isolado
- **Cores do logo:** Funciona em cor primária, branco e preto

---

## 3. Diretrizes de Design (Design System)

### 3.1 Paleta de Cores

A paleta atual (indigo/purple com sidebar quase preta) é visualmente pesada e não transmite confiança financeira. A nova paleta é inspirada em fintechs de referência como Stripe, Wise e Nubank: cores sóbrias com acentos vibrantes.

| Token | Cor | Hex | Uso |
|---|---|---|---|
| **Primary** | Indigo profundo | `#4F46E5` | Ações principais, links, botões primários |
| **Primary Light** | Indigo claro | `#EEF2FF` | Backgrounds de destaque, hover states |
| **Secondary** | Slate escuro | `#0F172A` | Textos principais, headers |
| **Accent** | Emerald | `#10B981` | Sucesso, valores positivos, confirmações |
| **Warning** | Amber | `#F59E0B` | Alertas, pendências |
| **Danger** | Rose | `#E11D48` | Erros, bloqueios, valores negativos |
| **Surface** | Branco | `#FFFFFF` | Cards, modais |
| **Background** | Slate 50 | `#F8FAFC` | Background geral da aplicação |
| **Border** | Slate 200 | `#E2E8F0` | Bordas de cards e tabelas |
| **Muted** | Slate 500 | `#64748B` | Textos secundários, labels |

**Regra fundamental:** A sidebar deve ser **clara** (branco ou slate-50), não escura. Sidebars escuras em produtos B2B financeiros criam uma atmosfera pesada e reduzem a legibilidade. Referências: Stripe Dashboard, Linear, Notion.

### 3.2 Tipografia

| Elemento | Font | Weight | Size | Tracking |
|---|---|---|---|---|
| **H1 (títulos de página)** | Inter | 700 (Bold) | 28px | -0.02em |
| **H2 (subtítulos)** | Inter | 600 (Semibold) | 20px | -0.01em |
| **H3 (cards)** | Inter | 600 (Semibold) | 16px | 0 |
| **Body** | Inter | 400 (Regular) | 14px | 0 |
| **Caption** | Inter | 500 (Medium) | 12px | 0.01em |
| **Mono (IDs, código)** | JetBrains Mono | 400 | 13px | 0 |

### 3.3 Componentes-Chave

**Cards:** Border-radius de 12px, sombra sutil (`0 1px 3px rgba(0,0,0,0.04)`), borda de 1px em slate-200. Sem gradientes nos ícones — usar backgrounds coloridos sutis.

**Badges de status:**

| Status | Background | Text | Border |
|---|---|---|---|
| Ativo / Pago | `#DCFCE7` | `#166534` | `#BBF7D0` |
| Pendente | `#FEF9C3` | `#854D0E` | `#FDE68A` |
| Expirado / Bloqueado | `#FEE2E2` | `#991B1B` | `#FECACA` |
| Cancelado | `#F1F5F9` | `#475569` | `#E2E8F0` |

**Tabelas:** Header com background slate-50, linhas com hover em slate-50, bordas horizontais apenas (sem grid completo). IDs em fonte mono com botão de copiar ao hover.

**Empty states:** Ilustração SVG minimalista + título descritivo + call-to-action primário. Nunca apenas texto.

### 3.4 Sidebar (Nova Abordagem)

- **Background:** Branco (`#FFFFFF`) com borda direita em slate-200
- **Logo:** Símbolo Vortex + "Vortex" em semibold, sem "ADMIN CONSOLE"
- **Navegação:** Ícones Lucide React em slate-500, texto em slate-700, item ativo com background indigo-50 e texto indigo-700
- **Sem labels de seção** como "MENU PRINCIPAL" — a hierarquia é dada pelo espaçamento
- **Footer da sidebar:** Avatar do admin com nome e role, botão de logout discreto

---

## 4. Tom de Voz

### 4.1 Princípios

| Princípio | Significado | Exemplo correto | Exemplo incorreto |
|---|---|---|---|
| **Preciso** | Usar termos técnicos corretos sem simplificar demais | "Cobrança criada com sucesso" | "Deu certo! 🎉" |
| **Confiante** | Afirmativo, sem hesitação | "Saldo disponível: R$ 1.000,00" | "Seu saldo parece ser R$ 1.000,00" |
| **Conciso** | Direto ao ponto, sem floreios | "5 clientes ativos" | "Você tem um total de 5 clientes que estão ativos no momento" |
| **Respeitoso** | Formal sem ser frio | "Bom dia, Administrador" | "Boa noite, Administrador 👋" |

### 4.2 Regras Específicas

- **Nunca usar emojis** em interfaces de produto. Emojis são para marketing e redes sociais.
- **Nunca usar dados falsos** para parecer que o sistema está funcionando. Se não há dados, mostrar um empty state honesto.
- **Valores monetários** sempre com `R$` e duas casas decimais.
- **Datas** no formato `dd/mm/aaaa` com hora quando relevante.
- **Saudação:** "Bom dia/Boa tarde/Boa noite" sem emoji, seguido do nome do usuário.
- **Erros:** Explicar o que aconteceu e o que o usuário pode fazer. Nunca "Erro 500" ou "Algo deu errado".

---

## 5. Propostas de Melhoria por Tela

### 5.1 Dashboard

| Problema atual | Melhoria proposta |
|---|---|
| Trends hardcoded (+12%) | Calcular variação real vs. período anterior. Se não há dados suficientes, não mostrar trend. |
| Gráficos com Math.random() | Usar dados reais da API. Se não há dados, mostrar empty state com "Dados insuficientes para gráfico". |
| Emoji no greeting | Remover emoji. Usar "Bom dia, [Nome]" baseado no horário. |
| 4 KPI cards genéricos | Redesenhar com ícones Lucide, valores reais, e trend apenas quando calculável. |
| PieChart de status com dados fixos | Calcular distribuição real dos status das cobranças. |

### 5.2 Tabelas (Clientes, Cobranças, Payouts)

| Problema atual | Melhoria proposta |
|---|---|
| IDs truncados sem copiar | Mostrar ID curto + botão de copiar ID completo ao hover |
| Sem ordenação de colunas | Adicionar sort por clique no header |
| Badges muito pequenos | Aumentar padding, usar cores mais suaves (ver seção 3.3) |
| Ícone de olho para detalhes | Usar row clicável inteira, com chevron-right no final |

### 5.3 Landing Page

| Problema atual | Melhoria proposta |
|---|---|
| Emojis como ícones (📥, 📤) | Substituir por ícones SVG do Lucide ou Heroicons |
| Nome "Pix Platform" | Substituir por "Vortex Pay" |
| Logo emoji ⚡ | Substituir pelo logo SVG da Vortex |
| Seção de pricing genérica | Adicionar toggle mensal/anual e destaque visual mais forte |

---

## 6. Resumo Executivo

A plataforma possui uma base técnica excepcional que está sendo subvalorizada por uma camada de apresentação inconsistente. As três ações de maior impacto são:

1. **Renomear para Vortex Pay** e criar uma identidade visual profissional com logo, paleta e tipografia coerentes.
2. **Eliminar todos os dados falsos** do dashboard e substituir por dados reais ou empty states honestos.
3. **Redesenhar a sidebar e os componentes** seguindo o design system proposto, com sidebar clara, badges legíveis e tabelas profissionais.

Essas mudanças transformam a percepção do produto de "projeto técnico bem feito" para "plataforma enterprise pronta para o mercado".
