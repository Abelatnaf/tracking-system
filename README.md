# Excavator Rental Tracking System

Excavator rental management app built with React + Vite + Tailwind. Data is stored in Notion databases, and all Notion calls are proxied through serverless API routes.

## Stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Vercel Serverless Functions (`/api`)
- Data Layer: Notion API via `@notionhq/client`
- Deployment: Vercel

## Required Notion Databases

Create and share these databases with your Notion integration:

- Machines
  - `Name` (Title)
  - `Model` (Text)
  - `Year` (Number)
  - `Status` (Select: `Available`, `Rented`, `Under Maintenance`)
  - `Notes` (Text)
- Clients
  - `Company Name` (Title)
  - `Contact Person` (Text)
  - `Phone Number` (Phone)
  - `Location` (Text)
  - `Notes` (Text)
- Rentals
  - `Rental ID` (Title)
  - `Machine` (Relation -> Machines)
  - `Client` (Relation -> Clients)
  - `Start Date` (Date)
  - `Expected End Date` (Date)
  - `Daily Rate` (Number)
  - `Status` (Select: `Active`, `Completed`)
  - `Notes` (Text)
- Payments
  - `Payment Reference` (Title)
  - `Rental` (Relation -> Rentals)
  - `Amount` (Number)
  - `Date Received` (Date)
  - `Notes` (Text)

## Environment Variables

Set the following in local `.env` and in Vercel project settings:

- `NOTION_TOKEN`
- `NOTION_MACHINES_DB`
- `NOTION_CLIENTS_DB`
- `NOTION_RENTALS_DB`
- `NOTION_PAYMENTS_DB`

Copy template:

```bash
cp .env.example .env
```

## Local Development

Install dependencies and start Vite:

```bash
npm install
npm run dev
```

`vite.config.js` includes a local API bridge so frontend `/api/*` requests call the same handlers used in production.

## Build and Lint

```bash
npm run lint
npm run build
```

## Deploy

Deploy the app and serverless routes:

```bash
vercel --prod
```

The `/api` directory is automatically deployed as serverless functions by Vercel.
