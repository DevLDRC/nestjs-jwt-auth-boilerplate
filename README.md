# nestjs-jwt-auth

Boilerplate em NestJS com autenticação JWT e configuração de banco de dados via TypeORM.

## O que existe no projeto

- Cadastro de usuário.
- Login com JWT Bearer Token.
- Leitura do usuário autenticado.
- Atualização do próprio usuário autenticado.
- Alteração de senha do próprio usuário autenticado.
- Exclusão do próprio usuário autenticado.
- Hash de senha com `bcryptjs`.
- Configuração de banco com suporte a `better-sqlite3` e `postgres`.
- `ValidationPipe` global com `whitelist` e `forbidNonWhitelisted`.
- Filtro global de exceções com resposta padronizada.
- `helmet` configurado na aplicação.
- CORS com whitelist baseada em variável de ambiente.
- Rate limit global com `@nestjs/throttler`.

## Stack usada

- NestJS 11
- TypeORM
- JWT
- Passport JWT
- better-sqlite3
- PostgreSQL
- Biome
- Jest
- Supertest

## Estrutura principal

```text
src/
  auth/
  common/
  user/
tests/
  app.e2e-spec.ts
  jest-e2e.json
rest-client.http
.env-example
```

## Requisitos

- Node.js
- npm

## Instalação

```bash
npm install
```

## Configuração

Copie o arquivo de exemplo:

```bash
cp .env-example .env
```

No Windows PowerShell:

```powershell
Copy-Item .env-example .env
```

## Variáveis de ambiente

As variáveis disponíveis hoje no projeto são:

| Variável | Uso no projeto |
| --- | --- |
| `DB_TYPE` | Define o banco. O código trata `better-sqlite3` e, caso contrário, usa configuração de `postgres`. |
| `DB_DATABASE` | Caminho do arquivo SQLite ou nome do banco PostgreSQL. |
| `DB_HOST` | Host do PostgreSQL. |
| `DB_PORT` | Porta do PostgreSQL. |
| `DB_USERNAME` | Usuário do PostgreSQL. |
| `DB_PASSWORD` | Senha do PostgreSQL. |
| `DB_SYNCHRONIZE` | Ativa `synchronize` quando o valor é `"1"`. |
| `DB_AUTO_LOAD_ENTITIES` | Ativa `autoLoadEntities` quando o valor é `"1"`. |
| `JWT_SECRET` | Obrigatória para inicializar o módulo JWT e a estratégia JWT. |
| `JWT_EXPIRATION` | Existe no `.env-example`, mas a implementação atual não usa essa variável. O token é assinado com expiração fixa de `1d`. |
| `APP_PORT` | Porta da aplicação. Se não existir, o código usa `3001`. |
| `NODE_ENV` | Está presente no `.env-example`, mas não é lida no código atual. |
| `CORS_WHITELIST` | Lista de origens separadas por espaço usada no CORS. |

## Banco de dados

### SQLite

O `.env-example` já vem configurado para SQLite:

```env
DB_TYPE=better-sqlite3
DB_DATABASE=./db.sqlite
DB_SYNCHRONIZE=1
DB_AUTO_LOAD_ENTITIES=1
```

### PostgreSQL

O projeto também possui ramo de configuração para PostgreSQL em `AppModule`, usando:

- `DB_HOST`
- `DB_PORT`
- `DB_USERNAME`
- `DB_PASSWORD`
- `DB_DATABASE`
- `DB_SYNCHRONIZE`
- `DB_AUTO_LOAD_ENTITIES`

## Como rodar

Desenvolvimento:

```bash
npm run start:dev
```

Produção com build local:

```bash
npm run build
npm run start:prod
```

## Scripts disponíveis

```bash
npm run build
npm run start
npm run start:dev
npm run start:debug
npm run start:prod
npm run biome:check
npm run test
npm run test:watch
npm run test:cov
npm run test:debug
npm run test:e2e
```

## Segurança e comportamento global

### Validação

O projeto registra `ValidationPipe` global com:

- `whitelist: true`
- `forbidNonWhitelisted: true`

### CORS

O CORS:

- permite requisições sem `origin`;
- permite origens contidas em `CORS_WHITELIST`;
- nega origens fora da whitelist.

A whitelist é lida como uma string separada por espaços.

### Helmet

O projeto usa `helmet` com:

```ts
crossOriginResourcePolicy: { policy: "cross-origin" }
```

### Rate limit

Existe um `APP_GUARD` global com `ThrottlerGuard` configurado com:

- `ttl: 10000`
- `limit: 10`
- `blockDuration: 5000`

### JWT e invalidação de sessão

Ao fazer login:

- o token JWT é gerado com `sub` e `email`;
- o campo `forceLogout` do usuário é redefinido para `false`.

Ao alterar e-mail ou senha:

- `forceLogout` é definido como `true`.

Na validação do JWT:

- se o usuário não existir, o acesso é negado;
- se `forceLogout` estiver `true`, o acesso é negado e o usuário precisa logar novamente.

## Entidade atual

Hoje o projeto possui uma entidade:

### `User`

Campos:

- `id` (`uuid`)
- `name`
- `email` (`unique`)
- `password`
- `forceLogout`
- `createdAt`
- `updatedAt`

## Endpoints

### `POST /user`

Cria um usuário.

Body:

```json
{
  "name": "John Doe",
  "email": "johndoe@example.com",
  "password": "123456"
}
```

Resposta:

- retorna `id`, `name`, `email`, `createdAt`, `updatedAt`;
- não retorna `password`.

### `POST /auth/login`

Autentica um usuário.

Body:

```json
{
  "email": "johndoe@example.com",
  "password": "123456"
}
```

Resposta:

```json
{
  "accessToken": "..."
}
```

### `GET /user/me`

Retorna o usuário autenticado.

Headers:

```http
Authorization: Bearer <token>
```

### `PATCH /user/me`

Atualiza `name` e/ou `email` do usuário autenticado.

Headers:

```http
Authorization: Bearer <token>
```

Body possível:

```json
{
  "name": "John Doe Updated"
}
```

ou

```json
{
  "email": "newemail@example.com"
}
```

Observação:

- o DTO aceita atualização parcial de `name` e `email`;
- se nenhum dos dois for enviado, o serviço retorna erro de requisição inválida.

### `PATCH /user/me/password`

Atualiza a senha do usuário autenticado.

Headers:

```http
Authorization: Bearer <token>
```

Body:

```json
{
  "currentPassword": "123456",
  "newPassword": "654321"
}
```

Observação:

- após a troca de senha, `forceLogout` é ativado;
- o token anterior deixa de funcionar.

### `DELETE /user/me`

Remove o usuário autenticado.

Headers:

```http
Authorization: Bearer <token>
```

## Formato de erro

O filtro global de exceções retorna JSON no formato:

```json
{
  "message": ["..."],
  "error": "Error Name",
  "statusCode": 400
}
```

## Testes

Os testes end-to-end ficam em `tests/app.e2e-spec.ts` e cobrem:

- criação de usuário sem expor senha;
- login com retorno de token;
- bloqueio de acesso a `/user/me` sem token;
- invalidação do token após troca de senha;
- isolamento entre usuários autenticados.

Rodar:

```bash
npm run test:e2e
```

Os testes usam:

- banco SQLite temporário em `tests/test.e2e.sqlite`;
- variáveis de ambiente configuradas no próprio teste.

## Arquivo para requisições manuais

O projeto inclui `rest-client.http` com um fluxo completo para:

- criar usuário;
- autenticar;
- ler o próprio perfil;
- atualizar o próprio perfil;
- trocar senha;
- autenticar novamente com a nova senha;
- deletar o usuário.

## Validação feita neste estado do projeto

Nesta análise, os seguintes comandos executaram com sucesso:

```bash
npm run build
npm run biome:check
npm run test:e2e
```

## Observações importantes do estado atual

- O projeto não possui migrations.
- O projeto não expõe rota `GET /`.
- O `.env-example` contém `NODE_ENV`, mas essa variável não é lida no código atual.
