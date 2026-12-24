# Portal Fraternidade Adonhiram — Fase 1

Next.js 16 · Drizzle · Turso (SQLite) · Auth.js com login Google.

## O que já funciona

- **Login com Google** só para quem o admin cadastrou e está ativo. Não existe cadastro aberto.
- **Membros** (`/admin/membros`): o admin cadastra o Gmail, a entidade, o grau ou nível, o perfil, o cargo, o CIM, o telefone, o aniversário e a família (esposa/cunhada, filhos). Quem está inativo perde o acesso na hora e os posts dele continuam no ar.
- **Blog** (`/blog`): cada post é público ou restrito por grau dentro da entidade. A restrição funciona em cascata: Aprendiz < Companheiro < Mestre.
  - **Autor:** escreve e envia o post para revisão.
  - **Admin da entidade:** revisa e publica.
- **Perfis:**

| Perfil | O que pode fazer |
|---|---|
| Membro | Lê |
| Autor | Escreve e envia para revisão |
| Admin da entidade | Gerencia membros e posts da própria entidade |
| Admin master | Gerencia tudo e vê tudo |

Todas as regras de acesso ficam em [`lib/access.ts`](lib/access.ts) e são checadas no servidor, em toda página e toda ação.

## Rodar localmente

```bash
npm install
cp .env.example .env.local
npx auth secret              # escreve o AUTH_SECRET no .env.local
npm run db:migrate
npm run db:seed:demo         # membros e posts fictícios
npm run dev
```

Com `DEV_LOGIN=1`, a tela **Área do Irmão** mostra um seletor para entrar como qualquer membro, sem Google. Isso só funciona fora de produção.

## Configurar o login com Google

1. Abra o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto. De preferência use a conta Google da Loja, para o portal não depender de uma pessoa.
2. Em **APIs e serviços → Tela de consentimento OAuth**, escolha o tipo *Externo*.
   - Nome do app: "Portal Fraternidade Adonhiram".
   - Escopos: só e-mail e perfil.
   - Publique o app. Com esses escopos básicos, a verificação do Google não é exigida.
3. Em **Credenciais → Criar credenciais → ID do cliente OAuth**, escolha *Aplicativo da Web* e cadastre estes URIs de redirecionamento:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://SEU-DOMINIO/api/auth/callback/google`
4. Copie o ID e a chave secreta para `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET`.

## Publicar (Vercel + Turso)

1. Crie o banco no Turso:
   ```bash
   turso db create adonhiram
   ```
2. Pegue a URL e o token do banco:
   ```bash
   turso db show adonhiram --url
   ```
   ```bash
   turso db tokens create adonhiram
   ```
3. Na Vercel, importe o repositório com **Root Directory = `portal`**.
4. Cadastre as variáveis na Vercel: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `AUTH_SECRET`, `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET`. Não cadastre `DEV_LOGIN`.
5. Na sua máquina, com as variáveis de produção, rode a migração e crie o primeiro admin:
   ```bash
   npm run db:migrate
   ```
   ```bash
   BOOTSTRAP_MASTER_EMAIL=... npm run db:seed
   ```

## Estrutura

```
auth.ts                 Auth.js: Google + login de dev; barra e-mails não cadastrados
lib/access.ts           regras de permissão (ler, publicar, gerenciar membros)
lib/db/schema.ts        tabelas: members, family_members, posts
lib/session.ts          getViewer(): relê o membro do banco a cada requisição
app/blog/               lista e post
app/admin/membros/      cadastro de membros e família
app/admin/posts/        editor e fila de revisão
drizzle/                migrações SQL geradas (npm run db:generate)
```
