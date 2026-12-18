# test_w — E-commerce SPA (Wompi)

SPA de comercio electrónico con flujo transaccional, integración con Wompi (sandbox), resiliencia ante recarga y arquitectura hexagonal.

> **Estado / tag:** `postgres-working` — En este punto el sistema funciona con **PostgreSQL (Prisma)**. PostgreSQL se mantiene soportado; ahora también existe soporte para **DynamoDB** mediante switch por configuración.

## Stack

- **Monorepo:** NX (pnpm)
- **Frontend:** React + Vite + TanStack Query (estado servidor) + Redux Toolkit (estado UI mínimo)
- **Backend:** NestJS + Prisma + PostgreSQL
- **Pagos:** Wompi Sandbox (tokenización en frontend, cobro en backend)
- **Patrones:** Hexagonal (Ports & Adapters), ROP (`neverthrow`) en casos de uso, eventos de dominio (in-memory bus)

## Estructura

```text
apps/
  web/    # React SPA (mobile-first)
  api/    # NestJS API
libs/     # módulos (dominio/aplicación/infra/ui) - estructura base
prisma/
  schema.prisma
  seed.js
docs/postman/
```

### Backend (hexagonal por módulo)

`apps/api/src/modules/<module>/{domain,application,infrastructure,presentation}`

- `domain`: entidades, puertos (interfaces), errores
- `application`: casos de uso (ROP con `neverthrow`)
- `infrastructure`: adapters (Prisma, Wompi)
- `presentation`: controllers (sin lógica de negocio)

Módulos: `catalog`, `checkout`, `customer` (vía auth/user), `delivery`, `payment`, `auth`.

### Frontend

- `components` presentacionales / `containers` lógica (en `app.tsx` flujo principal)
- TanStack Query: producto, config, transacción
- Redux: `authSession` + `checkoutUi` (paso/modal) persistido saneado en `localStorage` (**sin PAN/CVV**)

## Modelo de datos

- **Product**: id, name, description, priceInCents, currency, stock, imageUrl
- **User/Customer**: auth + datos de cliente/entrega
- **Transaction**: reference(unique), productId, customerId, amounts, status(PENDING|APPROVED|DECLINED|ERROR|VOIDED), wompi ids, paymentBrand/last4, idempotencyKey
- **Delivery**: transactionId(unique), customerId, addressLine, city, status(PENDING|ASSIGNED|SHIPPED|DELIVERED|CANCELLED)

Spec DynamoDB (intercambiable por puertos): tabla single-table `PK/SK/GSI1/GSI2` (`PRODUCT#id`, `TX#id`, `TXREF#ref`, `CUSTOMER#id`, `DELIVERY#id`).

## Flujo transaccional

1. UI carga producto (`GET /api/products/:id`).
2. Usuario abre modal y completa tarjeta/entrega (validación + detección VISA/MasterCard).
3. Front tokeniza tarjeta directo en Wompi (public key) → `cardToken` (PAN/CVV no toca backend).
4. `POST /api/transactions` crea tx `PENDING` **idempotente** y reserva stock atómicamente.
5. `POST /api/transactions/:id/pay` cobra en Wompi, actualiza tx, asigna delivery y confirma/repone stock.
6. UI muestra resultado y vuelve a Product Page con stock actualizado.

Resiliencia: el estado saneado se guarda en `localStorage` y se reconcilia con `GET /api/transactions/:id` al recargar.

## Setup

### 1) Requisitos

- Node 20+ / pnpm
- Docker (para Postgres)

### 2) Instalar

```bash
pnpm install
cp .env.example .env
```

### 3) Base de datos (PostgreSQL - default, tag `postgres-working`)

```bash
pnpm db:up
pnpm prisma:generate
pnpm prisma migrate dev --name init
pnpm prisma:seed
```

### 3b) Base de datos (DynamoDB - switch)

Soporta **DynamoDB Local (docker)** y **AWS DynamoDB** (mismo código, por env).

```bash
pnpm db:dynamo:up
pnpm db:dynamo:create-table
pnpm db:dynamo:seed
```

Luego en `.env`:

```bash
DB_PROVIDER=dynamodb
DYNAMODB_ENDPOINT=http://localhost:8000   # local; en AWS omitir
DYNAMODB_TABLE=store
AWS_REGION=us-east-1
```

> PostgreSQL no se elimina: cambia `DB_PROVIDER=postgres` para volver a Prisma/Postgres.

### 4) Correr

```bash
pnpm serve:api   # http://localhost:3000/api
pnpm serve:web   # http://localhost:4200
```

Login demo (seed): `demo@store.test` / `password123`

## Variables de entorno

Ver `.env.example`. Incluye DB, JWT, Wompi sandbox keys, y fees.

## API (principales)

- `POST /api/auth/register` | `POST /api/auth/login` | `GET /api/auth/me`
- `GET /api/products` | `GET /api/products/:id`
- `GET /api/payments/config` (public config + acceptance token)
- `POST /api/transactions` (auth, idempotente, crea PENDING + reserva stock)
- `POST /api/transactions/:id/pay` (auth, idempotente, cobra con Wompi)
- `GET /api/transactions/:id` (auth, owner)
- `GET /api/deliveries/:id` | `GET /api/deliveries?transactionId=`
- `GET /api/health`

## Seguridad / validaciones

- PAN/CVV no se almacenan ni se envían al backend; solo `cardToken` Wompi + `brand/last4`.
- Validación de tarjeta (Luhn/exp/CVC) y campos de entrega en UI.
- Montos recalculados server-side; stock reservado atómicamente; idempotencia por `idempotencyKey/reference`.
- Auth JWT; transacciones/deliveries solo visibles para el dueño.

## Notas

- Wompi: usar tarjetas de prueba sandbox. La tokenización se hace desde el frontend contra Wompi.
- La colección Postman base está en `docs/postman/`.

## Seguridad (OWASP / headers)

- API usa `helmet()` para security headers.
- CORS configurable por `ALLOWED_ORIGINS`.
- Validación de entrada con `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) + DTOs `class-validator`.
- Rate limiting global con `@nestjs/throttler`.
- Tokens/firmas de Wompi en backend (`WOMPI_INTEGRITY_SECRET`); frontend solo tokeniza tarjeta con llave pública.
- HTTPS en producción vía CloudFront / API Gateway.

## Deploy (Cloud)

### URLs desplegadas (actual)

- **SPA (web, S3 static website):** http://jamlfy-store-web-prod-010169971699.s3-website-us-east-2.amazonaws.com
- **API (Lambda Function URL):** https://2mc7xv2in7vhsotx6itph2chva0oprjo.lambda-url.us-east-2.on.aws/api
- **Región AWS:** `us-east-2` (DynamoDB tabla `store`, Lambda `store-api-prod`, bucket `jamlfy-store-web-prod-010169971699`)

### API (AWS Lambda)

- Handler: `apps/api/src/lambda.ts` (Nest + `@codegenie/serverless-express`).
- Config: `serverless.yml`.
- Deploy: `pnpm deploy:api` (requiere credenciales AWS y `DATABASE_URL`).

### Web (S3 + CloudFront)

- Build: `pnpm nx build web --skip-nx-cache`
- Deploy: `pnpm deploy:web` (requiere `WEB_BUCKET` y `CLOUDFRONT_DISTRIBUTION_ID`).
- Recomendado: CloudFront con origen S3 y behavior `/api/*` hacia API Gateway (mismo dominio/HTTPS).

### Comandos de calidad

- `pnpm test:cov` (coverage > 80%)
- `pnpm test:cov:file` (guarda reporte en `coverage/coverage-report.txt`)
- `pnpm lint:no-any` (falla si existe `any` en código fuente)
