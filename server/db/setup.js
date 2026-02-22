const pool = require('./pool');

const schema = `
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ══════════════════════════════════════
-- ACCOUNTS (bank accounts, credit cards, etc.)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  type VARCHAR(30) NOT NULL CHECK (type IN ('checking', 'savings', 'credit_card', 'investment', 'loan', 'cash')),
  institution VARCHAR(100),
  balance DECIMAL(15, 2) NOT NULL DEFAULT 0,
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  color VARCHAR(7) DEFAULT '#34d399',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ══════════════════════════════════════
-- CATEGORIES (spending/income categories)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(60) NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  icon VARCHAR(10) DEFAULT '📁',
  color VARCHAR(7) DEFAULT '#64748b',
  budget_limit DECIMAL(12, 2),
  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ══════════════════════════════════════
-- TRANSACTIONS
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  amount DECIMAL(12, 2) NOT NULL,
  description VARCHAR(255) NOT NULL,
  notes TEXT,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_recurring BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ══════════════════════════════════════
-- BUDGETS (monthly budget targets)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  amount DECIMAL(12, 2) NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(category_id, month, year)
);

-- ══════════════════════════════════════
-- GOALS (financial goals with targets)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(10) DEFAULT '🎯',
  target_amount DECIMAL(12, 2) NOT NULL,
  current_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  target_date DATE,
  color VARCHAR(7) DEFAULT '#34d399',
  priority INTEGER DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ══════════════════════════════════════
-- BILLS (recurring bills / reminders)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS bills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  due_date DATE NOT NULL,
  frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('weekly', 'biweekly', 'monthly', 'quarterly', 'yearly', 'once')),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  icon VARCHAR(10) DEFAULT '📄',
  is_autopay BOOLEAN DEFAULT false,
  is_paid BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ══════════════════════════════════════
-- INVESTMENTS (portfolio holdings)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS investments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticker VARCHAR(10) NOT NULL,
  name VARCHAR(100) NOT NULL,
  shares DECIMAL(12, 4) NOT NULL,
  avg_cost DECIMAL(12, 4) NOT NULL,
  current_price DECIMAL(12, 4),
  asset_type VARCHAR(30) CHECK (asset_type IN ('stock', 'etf', 'bond', 'crypto', 'mutual_fund', 'reit', 'other')),
  account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ══════════════════════════════════════
-- NET WORTH SNAPSHOTS (monthly tracking)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS net_worth_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  total_assets DECIMAL(15, 2) NOT NULL,
  total_liabilities DECIMAL(15, 2) NOT NULL,
  net_worth DECIMAL(15, 2) NOT NULL,
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(snapshot_date)
);

-- ══════════════════════════════════════
-- RETIREMENT PROFILES
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS retirement_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  current_age INTEGER NOT NULL DEFAULT 30,
  retirement_age INTEGER NOT NULL DEFAULT 65,
  current_savings DECIMAL(15, 2) NOT NULL DEFAULT 0,
  monthly_contribution DECIMAL(12, 2) NOT NULL DEFAULT 0,
  expected_return DECIMAL(5, 2) NOT NULL DEFAULT 7.00,
  inflation_rate DECIMAL(5, 2) NOT NULL DEFAULT 2.50,
  desired_monthly_income DECIMAL(12, 2) NOT NULL DEFAULT 5000,
  social_security_estimate DECIMAL(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ══════════════════════════════════════
-- TAX ENTRIES (income & deductions per year)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS tax_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tax_year INTEGER NOT NULL,
  filing_status VARCHAR(20) NOT NULL DEFAULT 'single'
    CHECK (filing_status IN ('single','married_joint','married_separate','head_of_household')),
  -- Income sources
  w2_income DECIMAL(15,2) NOT NULL DEFAULT 0,
  freelance_income DECIMAL(15,2) NOT NULL DEFAULT 0,
  investment_income DECIMAL(15,2) NOT NULL DEFAULT 0,
  other_income DECIMAL(15,2) NOT NULL DEFAULT 0,
  -- Adjustments (above-the-line)
  retirement_contributions DECIMAL(12,2) NOT NULL DEFAULT 0,
  student_loan_interest DECIMAL(12,2) NOT NULL DEFAULT 0,
  hsa_contributions DECIMAL(12,2) NOT NULL DEFAULT 0,
  -- Deductions
  deduction_type VARCHAR(10) NOT NULL DEFAULT 'standard'
    CHECK (deduction_type IN ('standard','itemized')),
  itemized_deductions DECIMAL(12,2) NOT NULL DEFAULT 0,
  -- Credits
  tax_credits DECIMAL(12,2) NOT NULL DEFAULT 0,
  -- Withholding
  federal_withheld DECIMAL(12,2) NOT NULL DEFAULT 0,
  state_withheld DECIMAL(12,2) NOT NULL DEFAULT 0,
  state_code VARCHAR(2) NOT NULL DEFAULT 'CA',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(tax_year)
);

-- ══════════════════════════════════════
-- PROPERTIES (real estate portfolio)
-- ══════════════════════════════════════
CREATE TABLE IF NOT EXISTS properties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  address TEXT,
  property_type VARCHAR(20) NOT NULL DEFAULT 'single_family'
    CHECK (property_type IN ('single_family','condo','multi_family','commercial','land','other')),
  purchase_price DECIMAL(15,2) NOT NULL DEFAULT 0,
  current_value DECIMAL(15,2) NOT NULL DEFAULT 0,
  purchase_date DATE,
  mortgage_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  monthly_rent DECIMAL(12,2) NOT NULL DEFAULT 0,
  monthly_expenses DECIMAL(12,2) NOT NULL DEFAULT 0,
  color VARCHAR(7) DEFAULT '#34d399',
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ══════════════════════════════════════
-- INDEXES
-- ══════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_budgets_period ON budgets(year, month);
CREATE INDEX IF NOT EXISTS idx_bills_due_date ON bills(due_date);
CREATE INDEX IF NOT EXISTS idx_investments_ticker ON investments(ticker);
CREATE INDEX IF NOT EXISTS idx_net_worth_date ON net_worth_snapshots(snapshot_date DESC);
`;

async function setup() {
  console.log('🔧 Setting up database schema...');
  try {
    await pool.query(schema);
    console.log('✅ Database schema created successfully!');
  } catch (err) {
    console.error('❌ Error setting up database:', err.message);
  } finally {
    await pool.end();
  }
}

setup();
