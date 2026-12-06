# Próximos passos e pendências — DeliveryControl

> Atualizado em 06/12/2026. Este arquivo cobre o **fechamento do ambiente local**
> e o caminho até a **produção estável (Netlify + Render + Neon)**.
> Para o roadmap de produto, veja `TASKS.md`.
>
> ✅ **Ambiente local concluído em 06/12/2026**: login com Google funcionando
> em `http://localhost:5173` (frontend) + `http://localhost:3000` (API), banco
> Neon branch `dev`, e-mail/senha e Google validados no navegador.

---

## ✅ Estado atual (validado)

| Item | Status |
| :--- | :--- |
| Banco Neon branch `dev` (local) | ✅ criado, migrado e com seed |
| `/api/health` local | ✅ `database: connected`, `authProvider: better-auth` |
| Cadastro/login e-mail + senha | ✅ testado via API (sessão + rota protegida) |
| Login Google local | ✅ funcionando (validado no navegador em 06/12/2026) |
| `npm run lint` / `npm run build` | ✅ passando |
| Auditoria de segredos | ✅ nenhum segredo em arquivo versionado, frontend ou bundle |
| Banco Neon branch `production` | ✅ existe (tabelas criadas no 1º deploy do Render) |

Prova do health local:

```json
{"status":"ok","app":"DeliveryControl","database":"connected","authProvider":"better-auth","googleAuth":true}
```

`googleAuth: true` confirma que as credenciais Google foram carregadas pelo servidor.

---

## 1. Ambiente local — ✅ concluído (06/12/2026)

> Os passos abaixo ficam registrados como referência (ex.: ao configurar outra
> máquina). Nesta máquina já foram executados e validados.

### 1.1 Criar o OAuth Client de localhost (Google Cloud)

1. Acesse <https://console.cloud.google.com/apis/credentials>.
2. **Create credentials → OAuth client ID → Web application**.
3. Nome sugerido: `DeliveryControl Local`.
4. **Authorized JavaScript origins**
   - `http://localhost:5173`
   - `http://localhost:3000`
5. **Authorized redirect URIs**
   - `http://localhost:3000/api/auth/callback/google`
6. Copie o **Client ID** e o **Client Secret**.

> Use um client **separado** do de produção. Não reaproveite.

### 1.2 Preencher o `.env` da raiz

Adicione (sem prefixo `VITE_`, são exclusivos do servidor):

```env
GOOGLE_CLIENT_ID="SEU_CLIENT_ID.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="SEU_CLIENT_SECRET"
```

Confirme também:

```env
BETTER_AUTH_ENABLED=true
BETTER_AUTH_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173
VITE_GOOGLE_AUTH_ENABLED=true
```

> O `.env` está no `.gitignore`. **Nunca** cole o secret no chat, em issue ou no frontend.

### 1.3 Subir e validar

```bash
npm run dev
```

Checklist de aceite do local:

- [x] `curl http://localhost:3000/api/health` retorna `googleAuth: true`
- [x] Em <http://localhost:5173> o botão **Continuar com Google** aparece
- [x] Login Google redireciona para `accounts.google.com` e volta para `/home`
- [x] Login e-mail/senha continua funcionando
- [x] `npm run lint && npm run build` passam
- [ ] Sessão persiste após recarregar (cookie `better-auth.session_token`) — validar manualmente
- [ ] Cadastrar funcionário, lançar entrega e abrir o dashboard — validar manualmente

Se o Google retornar `redirect_uri_mismatch`, o redirect do passo 1.1 está diferente
do `BETTER_AUTH_URL` (precisa ser exatamente `http://localhost:3000/api/auth/callback/google`).

---

## 2. Comandos do dia a dia (local)

```bash
# Banco / migrações
npm run db:generate     # gera o Prisma Client
npm run db:deploy       # aplica migrações (usa DATABASE_URL_UNPOOLED)
npm run db:seed         # seed de desenvolvimento (bloqueado em produção)

# Rodar
npm run dev             # API :3000 + frontend :5173 (proxy /api)

# Validar
npm run lint
npm run build
npm start               # roda o bundle de produção (dist/server.cjs)
```

### Neon CLI (projeto já linkado)

```bash
npx --yes neon@latest status                 # branch atual e credenciais
npx --yes neon@latest branches list          # dev / production
npx --yes neon@latest checkout dev           # troca para a branch local
npx --yes neon@latest env pull               # reescreve só as vars do Neon no .env
npx --yes neon@latest psql dev -c "SELECT 1" # consulta rápida
```

- Projeto: `rapid-fog-14051204`
- Org: `org-muddy-tooth-46999245`
- Branch local: `dev` — `br-delicate-wildflower-bdcujuo4`
- Branch produção: `production` — `br-round-hill-bd690h95`

> `.neon` está no `.gitignore`. Em outra máquina, rode `neon checkout dev --create`
> para relinkar (a branch já existe, então use `checkout dev`).

---

## 3. Produção (Netlify + Render + Neon)

### 3.1 Banco

- Usar a branch **`production`** do Neon (não expira).
- `DATABASE_URL` = pooled (`...-pooler...`) → runtime.
- `DATABASE_URL_UNPOOLED` = direta → migrações do Prisma.
- Os valores estão em `.env.production` (ignorado pelo Git). Copie para o Render.

### 3.2 Render (API)

- Blueprint: `render.yaml`.
- Build já corrigido para instalar devDependencies (`npm install --include=dev`),
  pois `NODE_ENV=production` fazia o npm pular `prisma`/`esbuild`/`tsx`.
- O build roda `prisma migrate deploy` → cria as tabelas na branch `production`.
- Plano `free` hiberna após inatividade (1ª requisição fica lenta), mas **não apaga dados**.
  Se isso incomodar, subir para um plano pago.

Variáveis no painel do Render:

| Variável | Valor |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | pooled da branch `production` |
| `DATABASE_URL_UNPOOLED` | direta da branch `production` |
| `BETTER_AUTH_ENABLED` | `true` |
| `BETTER_AUTH_URL` | `https://SUA-API.onrender.com` |
| `FRONTEND_URL` | `https://SEU-FRONTEND.netlify.app` |
| `BETTER_AUTH_SECRET` | segredo próprio de produção (≥ 32 chars) |
| `JWT_SECRET` | segredo próprio de produção |
| `GOOGLE_CLIENT_ID` | client OAuth **de produção** |
| `GOOGLE_CLIENT_SECRET` | client OAuth **de produção** |

### 3.3 Netlify (frontend)

- `netlify.toml` já define build `npm run build:frontend`, publish `dist` e fallback SPA.
- Variáveis (no painel do Netlify, em **Site configuration → Environment variables**):

| Variável | Valor |
| :--- | :--- |
| `VITE_API_URL` | `https://SUA-API.onrender.com` |
| `VITE_GOOGLE_AUTH_ENABLED` | `true` |

> Variáveis `VITE_*` entram no bundle em tempo de build: depois de alterá-las é
> preciso **refazer o deploy** (Deploys → Trigger deploy → Clear cache and deploy site).
> `VITE_API_URL` **não** deve existir no local (o proxy do Vite cuida disso).

### 3.4 Google OAuth de produção (client separado)

- Authorized JavaScript origins: `https://SEU-FRONTEND.netlify.app`
- Authorized redirect URI: `https://SUA-API.onrender.com/api/auth/callback/google`

### 3.5 Aceite de produção

- [ ] `GET https://SUA-API.onrender.com/api/health` → `database: connected`, `googleAuth: true`
- [ ] Login Google no domínio do Netlify funciona (sem `state_mismatch`)
- [ ] Cadastro e-mail/senha funciona
- [ ] SPA recarrega em rotas profundas (rewrite ok)
- [ ] Nenhum segredo aparece no console do navegador nem no bundle

---

## 4. Pendências técnicas (menores)

- [ ] **Warning do `pg` sobre `sslmode=require`**: hoje é alias de `verify-full`.
      Funciona, mas em versões futuras muda. Opcional: usar
      `sslmode=verify-full` (mantém comportamento) ou `uselibpqcompat=true&sslmode=require`.
- [ ] **`.env.backup-local`** contém segredos gerados antigos; pode apagar se não precisar.
- [x] **Setup versionado**: `.agents/`, `skills-lock.json`, `opencode.jsonc`, `neon.ts`
      e a documentação foram commitados. O `vercel.json` foi removido (frontend é Netlify).
- [ ] **Testes E2E** com banco real: cadastro/login → funcionário → entrega → gasolina →
      dashboard → relatório, incluindo isolamento entre usuários.
- [ ] **Remover o JWT legado** quando ninguém mais depender de `BETTER_AUTH_ENABLED=false`.

---

## 5. Segurança — checklist para não expor chave

- [x] `.env`, `.env.production`, `.env.backup-local` e `.neon` no `.gitignore`.
- [x] Nenhum segredo em arquivo versionado, no frontend ou no `dist/`.
- [x] Nenhum segredo real no histórico do Git (só placeholders).
- [ ] Segredos de local e produção **diferentes** (`BETTER_AUTH_SECRET`, `JWT_SECRET`, OAuth).
- [ ] Segredos só em `.env` local e no painel do Render/Netlify (`sync: false`).
- [ ] Nunca usar prefixo `VITE_` em `DATABASE_URL`, `*_SECRET` ou `GOOGLE_CLIENT_SECRET`.
- [ ] Se algum secret vazar: rotacionar no Google Cloud / Neon e atualizar o ambiente.

---

## 6. Troubleshooting

| Sintoma | Causa provável | Ação |
| :--- | :--- | :--- |
| `EADDRINUSE :3000` | instância antiga rodando | encerrar o processo na porta 3000 e subir de novo |
| `DATABASE_URL é obrigatório` | `.env` sem URL | `npx --yes neon@latest env pull` |
| `googleAuth: false` | credenciais vazias | preencher `GOOGLE_CLIENT_ID/SECRET` e reiniciar |
| `redirect_uri_mismatch` | redirect divergente | conferir URL exata no Google Cloud |
| `state_mismatch` em produção | cookie cross-site | manter `BETTER_AUTH_URL` https e `FRONTEND_URL` correto |
| Health `503` em produção | banco inacessível | revisar `DATABASE_URL`/`DATABASE_URL_UNPOOLED` no Render |
| Build do Render falha em `prisma`/`esbuild` | devDeps puladas | confirmar `npm install --include=dev` no `render.yaml` |

---

## 7. Ordem sugerida

1. ~~Criar OAuth local → preencher `.env` → validar checklist da seção 1.3.~~ ✅ concluído
2. Commitar o setup que fizer sentido (seção 4).
3. Configurar Render (variáveis + blueprint) e rodar o primeiro deploy.
4. Configurar Netlify (`VITE_API_URL`) e refazer o deploy.
5. Criar OAuth de produção e validar o aceite da seção 3.5.
6. Rodar os testes E2E e atualizar `TASKS.md`.
