# Elysia with Bun runtime

## Getting Started
To get started with this template, simply paste this command into your terminal:
```bash
bun create elysia ./elysia-example
```

## Development
To start the development server run:

```bash
bun i
bun run dev
```

Open http://localhost:3000/ with your browser to see the result.

### Environment
Copy `.env.example` to `.env` and set `MONGODB_URI` (default is a local MongoDB instance):

```
MONGODB_URI=mongodb://127.0.0.1:27017/val-website
```

### API Endpoints
- POST `/api/tickets` — create ticket (body: `{ nickname, bankName, senderName }`) 
- GET `/api/tickets/:code` — fetch ticket by code
- PATCH `/api/tickets/:code/pay` — mark ticket as paid
- GET `/api/tickets` — list tickets (dev)
