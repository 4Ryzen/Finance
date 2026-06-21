# Controle Financeiro Pessoal

App full-stack para registrar receitas e despesas, organizadas por categoria,
com resumo financeiro e filtro por mês.

## Stack

- **Backend:** Node.js, Express, Prisma, SQLite, JWT, bcrypt, Zod
- **Frontend:** React, Vite, React Router, Tailwind CSS, Axios, Recharts

## Estrutura

```
finance-app/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma       # Modelos: User, Category, Transaction
│   ├── src/
│   │   ├── config/
│   │   │   └── prisma.js       # Instância única do Prisma Client
│   │   ├── controllers/        # Lógica de negócio
│   │   ├── middleware/
│   │   │   ├── auth.js         # Valida JWT
│   │   │   └── errorHandler.js
│   │   ├── routes/             # Define os endpoints
│   │   └── server.js           # Entry point da API
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/         # TransactionForm, TransactionList, SummaryCards, PrivateRoute
    │   ├── context/
    │   │   └── AuthContext.jsx # Estado global de autenticação
    │   ├── pages/               # Login, Register, Dashboard
    │   ├── services/
    │   │   └── api.js          # Cliente Axios com interceptor de token
    │   ├── App.jsx              # Rotas
    │   └── main.jsx
    └── package.json
```

## Como rodar

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run dev
```

A API sobe em `http://localhost:3001`.

> **Já tinha o projeto rodando desde a Camada 1 ou 2?** A Camada 3 adicionou
> os modelos `RecurringTransaction` e `Goal` ao `schema.prisma`. Rode mais uma
> migration para atualizar seu banco existente, sem perder os dados:
> ```bash
> npx prisma migrate dev --name add_recurring_and_goals
> ```

### 2. Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

O app sobe em `http://localhost:5173`.

### 3. Testar

1. Acesse `http://localhost:5173`
2. Crie uma conta (já vem com categorias padrão criadas automaticamente)
3. Adicione algumas transações e veja o resumo atualizar

## Endpoints da API

| Método | Rota                       | Descrição                          | Auth |
|--------|----------------------------|-------------------------------------|------|
| POST   | /api/auth/register         | Cria usuário                        | Não  |
| POST   | /api/auth/login            | Login                               | Não  |
| GET    | /api/auth/me                | Dados do usuário logado            | Sim  |
| GET    | /api/categories             | Lista categorias                   | Sim  |
| POST   | /api/categories             | Cria categoria                     | Sim  |
| PUT    | /api/categories/:id         | Edita categoria                    | Sim  |
| DELETE | /api/categories/:id         | Remove categoria                   | Sim  |
| GET    | /api/transactions           | Lista transações (filtros abaixo)  | Sim |
| POST   | /api/transactions           | Cria transação                     | Sim  |
| PUT    | /api/transactions/:id       | Edita transação                    | Sim  |
| DELETE | /api/transactions/:id       | Remove transação                   | Sim  |
| GET    | /api/transactions/summary   | Resumo (receita, despesa, saldo, por categoria) | Sim |
| GET    | /api/transactions/history   | Histórico de saldo dos últimos N meses (gráfico de linha) | Sim |
| GET    | /api/transactions/monthly-report | Relatório detalhado de um mês: gastos, receitas, comparação com mês anterior, gasto por categoria e status de metas | Sim |
| GET    | /api/recurring               | Lista transações recorrentes       | Sim |
| POST   | /api/recurring               | Cria recorrência                   | Sim |
| PUT    | /api/recurring/:id           | Edita recorrência                  | Sim |
| PATCH  | /api/recurring/:id/toggle     | Ativa/pausa recorrência            | Sim |
| DELETE | /api/recurring/:id           | Remove recorrência                 | Sim |
| POST   | /api/recurring/run-due        | Gera transações pendentes (chamado automaticamente ao carregar o dashboard) | Sim |
| GET    | /api/goals                   | Lista metas com progresso calculado | Sim |
| POST   | /api/goals                   | Cria meta                          | Sim |
| PUT    | /api/goals/:id                | Atualiza limite da meta            | Sim |
| DELETE | /api/goals/:id                | Remove meta                        | Sim |
| GET    | /api/export/csv               | Exporta transações em CSV          | Sim |
| GET    | /api/export/pdf               | Exporta relatório em PDF           | Sim |

### Filtros disponíveis em GET /api/transactions

- `month`, `year` — filtro por mês específico
- `startDate`, `endDate` — período customizado (sobrepõe month/year)
- `categoryId` — filtra por categoria
- `type` — `income` ou `expense`
- `search` — busca por texto na descrição
- `minAmount`, `maxAmount` — faixa de valor

## Camada 2 — o que foi implementado

- **Categorias customizáveis:** `CategoryManager.jsx` (modal) + rotas já existentes no backend (`categoryRoutes.js`)
- **Gráfico de pizza:** `CategoryPieChart.jsx`, alimentado pelo endpoint `/transactions/summary`
- **Gráfico de linha:** `BalanceLineChart.jsx`, alimentado pelo endpoint `/transactions/history`
- **Busca e filtros:** `FiltersPanel.jsx` no frontend + filtros expandidos em `transactionController.js` (`list`)

## Camada 3 — o que foi implementado

- **Transações recorrentes:**
  - Novo modelo `RecurringTransaction` no `schema.prisma`
  - `recurringController.js` com geração "sob demanda": toda vez que o dashboard carrega, o frontend chama `POST /recurring/run-due`, que verifica todas as recorrências ativas e cria as transações concretas que ainda não existem (sem precisar de cron job rodando em background — mais simples para um projeto de prática)
  - UI em `RecurringManager.jsx`

- **Metas de gasto com alerta visual:**
  - Novo modelo `Goal` no `schema.prisma` (limite por categoria + mês/ano)
  - `goalController.js` calcula o quanto já foi gasto na categoria naquele mês e devolve `status: "ok" | "warning" | "exceeded"`
  - UI em `GoalsManager.jsx` (barra de progresso colorida) e `GoalAlerts.jsx` (banner de alerta direto no dashboard quando uma meta está em 80%+ ou excedida)

- **Exportar relatório em PDF ou CSV:**
  - `exportController.js` no backend — CSV gerado como texto puro (sem biblioteca externa), PDF gerado com `pdfkit`
  - `ExportButtons.jsx` no frontend, que baixa o arquivo via blob

- **Modo escuro:**
  - `ThemeContext.jsx` gerencia o estado global e persiste a preferência em `localStorage`
  - Tailwind configurado com `darkMode: 'class'`
  - Todos os componentes receberam classes `dark:`

- **Responsivo:**
  - Grids que colapsam de 3 colunas para 1 em telas pequenas (`grid-cols-1 md:grid-cols-3`)
  - Textos, paddings e listas ajustados com `sm:` para não quebrar em mobile

## Relatório mensal narrativo

- Endpoint `GET /transactions/monthly-report?month=&year=` no backend
  (`monthlyReport` em `transactionController.js`) calcula, para um mês
  específico: total gasto, total recebido, saldo, variação percentual de
  despesas em relação ao mês anterior, detalhamento de gasto por categoria
  (com % do total) e o status de cada meta daquele mês.
- `MonthlyReport.jsx` no frontend transforma esses números em frases, do tipo
  *"Você gastou R$ 1.200,00 em Junho de 2026"*, junto com barras de progresso
  por categoria e por meta. Aparece logo abaixo dos cards de resumo no
  Dashboard, então a frase narrativa é a primeira coisa que o usuário lê
  depois dos números brutos.

## Notas de aprendizado

- A separação **controller / route / middleware** no backend é o padrão que
  você vai ver em praticamente qualquer API Node em empresa.
- O `AuthContext` e o `ThemeContext` no frontend seguem o mesmo padrão de
  Context API — qualquer componente acessa o estado global via `useAuth()`
  ou `useTheme()`, sem precisar passar props manualmente em cada nível.
- O Prisma já cuida das migrations do banco; depois de mudar o `schema.prisma`,
  rode `npx prisma migrate dev --name nome_da_mudanca` de novo. Como a Camada 3
  adicionou os modelos `RecurringTransaction` e `Goal`, você vai precisar
  rodar uma nova migration antes de testar essas funcionalidades.
- A estratégia de "gerar recorrências sob demanda" (ao invés de um cron job)
  é uma simplificação proposital: evita ter que manter um processo rodando
  em segundo plano só para um projeto de prática. Em produção real, isso
  normalmente seria um job agendado (ex: `node-cron`, ou uma function
  agendada na nuvem).
