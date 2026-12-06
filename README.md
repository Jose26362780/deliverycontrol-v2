# DeliveryControl

Aplicação full stack para organizar operações de entrega: funcionários, turnos, despesas com combustível, indicadores e fechamento financeiro por período. O frontend React consome uma API REST em Node.js; em produção, os dados são persistidos em PostgreSQL.

## Preview

![Prévia do DeliveryControl](.github/cover.png)

## Sobre o projeto

O DeliveryControl reúne os registros operacionais e financeiros de uma operação de entregas. Cada usuário autenticado mantém seus próprios funcionários, entregas, despesas e configurações de divisão.

O backend calcula os valores financeiros e aplica as regras de negócio. A receita líquida é limitada a zero quando as despesas superam a receita bruta, e a divisão entre veículo e entregadores pode ser configurada por usuário.

## Tecnologias

### Frontend

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-443E38?style=for-the-badge)
![React Hook Form](https://img.shields.io/badge/React_Hook_Form-EC5990?style=for-the-badge)
![Recharts](https://img.shields.io/badge/Recharts-22B5BF?style=for-the-badge)

### Backend e infraestrutura

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-111827?style=for-the-badge)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)
![Render](https://img.shields.io/badge/Render-000000?style=for-the-badge&logo=render&logoColor=white)

Outras dependências usadas incluem Helmet, CORS, `express-rate-limit`, `bcryptjs`, `pg`, jsPDF e `jspdf-autotable`.

## Funcionalidades

- Cadastro e autenticação por e-mail e senha, além de Google OAuth opcional.
- Cadastro e manutenção de funcionários.
- Registro e consulta de entregas por período e funcionário.
- Controle de despesas com combustível, incluindo valor e litros.
- Dashboard e consultas analíticas.
- Configuração dos percentuais de divisão financeira.
- Relatórios financeiros por período e geração de PDF.
- Isolamento dos registros pelo usuário autenticado.

## Arquitetura

```text
deliverycontrol-v2/
├── backend/
│   ├── server.ts
│   └── server/
│       ├── auth/                 # Configuração do Better Auth
│       ├── config/               # Variáveis de ambiente e configuração
│       ├── db/                   # Prisma, persistência de desenvolvimento e mapeadores
│       ├── middlewares/          # Autenticação, validação e erros
│       ├── modules/              # Rotas, controllers e services por domínio
│       └── repositories/         # Consultas e persistência
├── frontend/
│   └── src/
│       ├── app/                  # Aplicação e navegação
│       ├── components/           # Componentes compartilhados
│       ├── features/             # Funcionalidades agrupadas por domínio
│       ├── services/             # Cliente HTTP e integrações
│       └── stores/               # Estado global, incluindo autenticação
├── prisma/
│   ├── schema.prisma             # Modelos PostgreSQL
│   ├── migrations/               # Migrações
│   └── seed.ts                   # Dados de demonstração
├── antigravity/                  # Regras, especificações e workflows
├── .env.example                  # Modelo de configuração local
├── netlify.toml                  # Build e fallback SPA do frontend
├── render.yaml                   # Serviço da API no Render
└── vite.config.ts                # Vite e proxy local de /api
```

### Fluxo da aplicação

O frontend é uma SPA organizada por funcionalidades. O cliente HTTP centraliza as chamadas para `/api`; durante o desenvolvimento, o Vite encaminha essas chamadas para o Express.

No backend, as requisições passam por rotas e middlewares e seguem para controllers, services e repositories. As rotas privadas usam a identidade autenticada para limitar o acesso aos dados do usuário. O armazenamento de produção usa Prisma e PostgreSQL; os repositories também mantêm um caminho JSON legado para desenvolvimento/migração.

### Autenticação

Better Auth é o fluxo principal quando `BETTER_AUTH_ENABLED=true`. Ele oferece sessões em cookie, login por e-mail/senha e Google OAuth quando as credenciais do provedor estão configuradas. O backend usa o adapter Prisma e as tabelas `users`, `accounts` e `sessions`.

O botão Google no frontend é controlado por `VITE_GOOGLE_AUTH_ENABLED`; o servidor só habilita o provedor quando recebe `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. Use um OAuth Client e segredos diferentes para localhost e produção. Nunca exponha `GOOGLE_CLIENT_SECRET` em variáveis `VITE_*`.

Quando Better Auth está desativado, o backend mantém rotas JWT legadas de cadastro e login para compatibilidade. Para novos ambientes, prefira Better Auth.

### Regras financeiras e persistência

O serviço financeiro centraliza o cálculo:

```text
receita líquida = máximo(0, receita bruta - despesas com gasolina)
```

Os percentuais de veículo e entregadores são configuráveis. O schema Prisma define usuários, contas e sessões, funcionários, entregas, despesas com gasolina e configurações de divisão. Valores monetários são persistidos com tipos decimais.

## API

As rotas da aplicação usam o prefixo `/api`. Endpoints de negócio exigem autenticação.

| Método                         | Endpoint                                                                                                                | Descrição                                                   |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `GET`                          | `/api/health`                                                                                                           | Estado da API, conexão com o banco e configuração do Google |
| `ALL`                          | `/api/auth/*`                                                                                                           | Better Auth: sessão, e-mail/senha e OAuth                   |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/employees`, `/api/employees/:id`                                                                                  | Listar, criar, consultar, atualizar e remover funcionários  |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/deliveries`, `/api/deliveries/:id`                                                                                | Consultar, registrar, atualizar e remover entregas          |
| `GET`, `POST`, `PUT`, `DELETE` | `/api/gasoline`, `/api/gasoline/:id`                                                                                    | Consultar e manter despesas com combustível                 |
| `GET`                          | `/api/dashboard`, `/api/dashboard/weekly`, `/api/dashboard/monthly`                                                     | Indicadores do dashboard                                    |
| `GET`                          | `/api/analytics/revenue`, `/api/analytics/deliveries`, `/api/analytics/gasoline`, `/api/analytics/distribution`         | Consultas analíticas                                        |
| `GET`                          | `/api/reports/financial`, `/api/reports/weekly`, `/api/reports/monthly`, `/api/reports/pdf`, `/api/reports/monthly/pdf` | Relatórios financeiros                                      |
| `GET`, `PUT`                   | `/api/settings/split`                                                                                                   | Consultar e atualizar percentuais de divisão                |

Com Better Auth desativado, o backend monta também as rotas legadas `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` e `GET /api/auth/me`.

## Como executar localmente

### Pré-requisitos

- Node.js 20 ou superior e npm.
- PostgreSQL acessível para autenticação Better Auth e persistência relacional.
- Credenciais de um OAuth Client Google separado, caso queira testar login social localmente.

### Instalação e configuração

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env` na raiz do repositório. No PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Configure `DATABASE_URL` com um banco de desenvolvimento, `BETTER_AUTH_SECRET` com pelo menos 32 caracteres e `BETTER_AUTH_URL=http://localhost:3000`. Não reutilize o banco nem os segredos de produção.

4. Para Google OAuth local, crie um OAuth Client separado no Google Cloud Console:
   - Origem JavaScript: `http://localhost:5173`.
   - URI de callback: `http://localhost:3000/api/auth/callback/google`.
   - Configure o `GOOGLE_CLIENT_ID` e o `GOOGLE_CLIENT_SECRET` desse client no `.env`.
   - Defina `VITE_GOOGLE_AUTH_ENABLED=true`. Para ocultar o botão, use `false`.

5. Gere o cliente Prisma e aplique as migrações:

   ```bash
   npm run db:generate
   npm run db:deploy
   ```

   A variável `DATABASE_URL_UNPOOLED` é opcional e pode ser usada para a conexão direta nas migrações; `DATABASE_URL` é usada pelo backend.

6. Inicie frontend e backend:

   ```bash
   npm run dev
   ```

   Frontend: `http://localhost:5173`

   API: `http://localhost:3000`

No desenvolvimento, não defina `VITE_API_URL`: o proxy do Vite encaminha `/api` para o backend local. Os arquivos `.env` são ignorados pelo Git; mantenha valores reais de credenciais fora dos arquivos versionados.

## Configuração de produção

A configuração versionada deste repositório publica o frontend no Netlify e a API no Render. O Render deve usar um PostgreSQL externo; `render.yaml` não vincula o banco Free do Render. O serviço Free do Render pode entrar em suspensão por inatividade e levar algum tempo para responder após ser reativado.

### API no Render

Configure no ambiente do serviço:

| Variável                                    | Valor                                                 |
| ------------------------------------------- | ----------------------------------------------------- |
| `NODE_ENV`                                  | `production`                                          |
| `DATABASE_URL`                              | URL pooled do banco de produção                       |
| `DATABASE_URL_UNPOOLED`                     | URL direta, usada nas migrações                       |
| `BETTER_AUTH_ENABLED`                       | `true`                                                |
| `BETTER_AUTH_SECRET`                        | Segredo de produção com pelo menos 32 caracteres      |
| `BETTER_AUTH_URL`                           | URL pública do **frontend** (Netlify) — o callback do Google passa pelo proxy `/api` do Netlify, mantendo os cookies first-party no Safari/iOS |
| `FRONTEND_URL`                              | Origem do frontend publicado                          |
| `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` | Client OAuth de produção                              |
| `JWT_SECRET`                                | Segredo aleatório para compatibilidade com JWT legado |

O build do serviço aplica as migrações e compila o backend. O healthcheck do Render usa `/api/health`.

### Frontend no Netlify

`netlify.toml` define `npm run build:frontend`, publica `dist`, configura o fallback da SPA e faz **proxy de `/api/*` para a API no Render** (mesma origem). Isto é obrigatório para o iOS/Safari: com origens diferentes, o ITP bloqueia os cookies de terceiros e a sessão perde-se após a autenticação. Por isso **não defina `VITE_API_URL`** no Netlify (o bundle usa `/api` relativo) e configure `VITE_GOOGLE_AUTH_ENABLED=true` se o OAuth estiver habilitado. Como as variáveis `VITE_*` são incluídas no bundle, faça um novo build após alterá-las. Se a URL pública do serviço Render for outra, ajuste o destino do proxy em `netlify.toml`.

No Google Cloud Console, registre a origem do frontend publicado e o callback **através do proxy do Netlify**:

```text
https://SEU-SITE.netlify.app/api/auth/callback/google
```

Use valores diferentes para banco, segredo Better Auth e OAuth entre desenvolvimento e produção. A URL de produção e a URL callback devem corresponder exatamente às cadastradas no provedor Google.

## Scripts

| Comando                  | Descrição                                                   |
| ------------------------ | ----------------------------------------------------------- |
| `npm run dev`            | Inicia frontend e backend em paralelo                       |
| `npm run dev:backend`    | Inicia somente a API                                        |
| `npm run dev:frontend`   | Inicia somente o Vite                                       |
| `npm run build`          | Gera Prisma Client, compila o frontend e empacota o backend |
| `npm run build:frontend` | Compila somente o frontend                                  |
| `npm start`              | Inicia o backend empacotado                                 |
| `npm run lint`           | Executa a verificação de tipos TypeScript                   |
| `npm run db:generate`    | Gera o Prisma Client                                        |
| `npm run db:migrate`     | Executa migrações em desenvolvimento                        |
| `npm run db:deploy`      | Aplica migrações existentes                                 |
| `npm run db:seed`        | Insere dados de demonstração                                |

## Testes

Há verificações das regras financeiras em `backend/server/modules/finance/finance.service.test.ts`. O projeto ainda não declara um comando de testes no `package.json`; `npm run lint` verifica os tipos, não executa testes.

## Documentação complementar

- [Regras e especificações do backend](antigravity/spec-kit/BACKEND_SPEC_KIT.md)
- [Especificação do projeto](antigravity/spec-kit/SPEC_KIT.md)
- [Coleção Insomnia](insomnia-deliverycontrol.json)
- [Guia da pasta Insomnia](insomnia/README.md)

## Sobre o autor

Engenheiro de Software com foco em desenvolvimento Full Stack e experiência com JavaScript, TypeScript, React, Angular e Node.js.

## Contato

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/jose-martinez-352032222/)
[![Gmail](https://img.shields.io/badge/Gmail-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:juniorjose1925@gmail.com)
[![Portfólio](https://img.shields.io/badge/Jose.Dev-0A0A0A?style=for-the-badge&logo=react&logoColor=white)](https://my-portfolio-jose-martinez.netlify.app/)
