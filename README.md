# Idempotence Exchange

API para gerenciamento de operações bancárias com garantia de idempotência, desenvolvida em Node.js com TypeScript, Express e PostgreSQL.

## 📋 Sobre o Projeto

Sistema de operações bancárias (depósito, saque e transferência) com garantia de idempotência através do uso de `external_id`, garantindo que requisições duplicadas não criem operações duplicadas.

## 🔧 Abordagem de Idempotência

Estratégia em três camadas:

1. **Serviço**: Verifica se já existe operação com o `external_id`
2. **Modelo**: Transação que verifica novamente e insere apenas se não existir
3. **Banco**: Índice único no `external_id` garante integridade em race conditions

**Fluxo**: Cliente envia `external_id` → Serviço valida e verifica → Modelo transaciona e insere → Em race condition, fallback busca operação criada.

## ⚖️ Tradeoffs

### Vantagens
- Garantia de idempotência mesmo em race conditions
- Performance: retorna imediatamente se `external_id` existe
- Simplicidade: não requer cache externo ou filas

### Desvantagens
- Dupla verificação (2 queries SELECT)
- Transações mais longas podem aumentar contenção
- Escalabilidade limitada em alta concorrência
- Dependência do cliente para gerar UUID corretamente

### Melhorias para Alta Escala
- **Cache Distribuído (Redis)**: Reduz interações com banco
- **Mensageria**: Desacopla componentes, processa assincronamente, melhora resiliência a falhas

## 🚀 Como Rodar

### Docker Compose
```bash
docker compose up
```
- PostgreSQL na porta `5433`
- Aplicação na porta `3001`
- Migrations executadas automaticamente

### Local
```bash
npm install
npm run migrate
npm run dev
```

## 📡 Endpoints

**Base URL**: `http://localhost:3001` (Docker) ou `http://localhost:3000` (Local)

### POST `/operations` - Criar operação

```bash
curl -X POST http://localhost:3001/operations \
  -H "Content-Type: application/json" \
  -d '{
    "external_id": "123e4567-e89b-12d3-a456-426614174000",
    "user_id": "123e4567-e89b-12d3-a456-426614174001",
    "amount": 1000,
    "currency": "USD",
    "type": "deposit"
  }'
```

### GET `/operations` - Listar todas operações

```bash
curl -X GET http://localhost:3001/operations
```

### GET `/operations/external-id` - Gerar UUID para `external_id`

```bash
curl -X GET http://localhost:3001/operations/external-id
```

## 💰 Operações

**Tipos**: `deposit`, `withdraw`, `transfer`

**Moedas**: USD, EUR, BRL, GBP, JPY, CAD, AUD, CHF, CNY, MXN

**Validações**: `external_id` e `user_id` (UUID), `amount` (número ≠ 0), `currency` e `type` (valores permitidos)

## 🗄️ Banco de Dados

**PostgreSQL** - Conexão:
- Host: `localhost`
- Port: `5433`
- Database: `idempotence_db`
- Username: `postgres`
- Password: `postgres`

## 🧪 Testes

```bash
npm test
```

Testes focam em validação de idempotência: operações com mesmo `external_id` retornam a mesma operação.

## 🛠️ Tecnologias

Node.js, TypeScript, Express, PostgreSQL, Docker, Jest
