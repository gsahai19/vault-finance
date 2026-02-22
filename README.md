# Vault - Personal Financial Planner

Full-stack personal finance app: React + Node.js/Express + PostgreSQL.

## Features
- Dashboard with net worth, income/expense charts, spending breakdown, goals, bills, investments
- Transactions with CRUD, filtering, pagination
- Budget tracking with category progress bars
- Financial goals with progress and quick-add funds
- Upcoming bills, investment portfolio, net worth trend

## Quick Start

### Prerequisites
- Node.js 18+, PostgreSQL 14+

### Setup
```bash
# Install all dependencies
cd server && npm install && cd ../client && npm install && cd ..

# Create database
createdb vault_finance

# Edit server/.env with your PostgreSQL credentials if needed

# Setup tables and seed demo data
cd server
node db/setup.js
node db/seed.js
cd ..

# Run both server (:5000) and client (:3000)
npm install && npm run dev
```

Visit http://localhost:3000

## API Endpoints
- GET /api/dashboard - Full aggregate data
- GET/POST /api/accounts - Account management
- GET/POST/PUT/DELETE /api/transactions - Transaction CRUD with filters
- GET/POST /api/categories - Category management
- GET/POST /api/budgets - Monthly budgets with spending
- GET/POST/PUT /api/goals - Financial goals
- GET/POST/PUT /api/bills - Bill management
- GET/POST/PUT /api/investments - Portfolio tracking

## Tech Stack
- Frontend: React 18, React Router, Recharts, Lucide Icons, Axios
- Backend: Node.js, Express, Helmet, Morgan
- Database: PostgreSQL with UUID keys and indexes
