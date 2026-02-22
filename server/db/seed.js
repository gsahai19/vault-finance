const pool = require('./pool');

async function seed() {
  console.log('🌱 Seeding database...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // ── Clear existing data ──
    await client.query('DELETE FROM net_worth_snapshots');
    await client.query('DELETE FROM properties');
    await client.query('DELETE FROM investments');
    await client.query('DELETE FROM bills');
    await client.query('DELETE FROM budgets');
    await client.query('DELETE FROM transactions');
    await client.query('DELETE FROM goals');
    await client.query('DELETE FROM categories');
    await client.query('DELETE FROM accounts');
    await client.query('DELETE FROM retirement_profiles');
    await client.query('DELETE FROM tax_entries');

    // ── Accounts ──
    const accounts = await client.query(`
      INSERT INTO accounts (name, type, institution, balance, color) VALUES
        ('Main Checking', 'checking', 'Chase Bank', 12450.00, '#34d399'),
        ('High-Yield Savings', 'savings', 'Marcus by Goldman', 38200.00, '#6366f1'),
        ('Visa Platinum', 'credit_card', 'Chase Bank', -2180.00, '#f87171'),
        ('Brokerage', 'investment', 'Fidelity', 72340.00, '#fbbf24'),
        ('Student Loan', 'loan', 'FedLoan', -29800.00, '#f472b6'),
        ('Emergency Cash', 'savings', 'Ally Bank', 18500.00, '#06b6d4'),
        ('Primary Home Mortgage', 'loan', 'Wells Fargo', -342000.00, '#6366f1'),
        ('Rental Property Mortgage', 'loan', 'Bank of America', -198500.00, '#a855f7')
      RETURNING id, name
    `);
    const acctMap = {};
    accounts.rows.forEach(r => acctMap[r.name] = r.id);

    // ── Categories ──
    const categories = await client.query(`
      INSERT INTO categories (name, type, icon, color, budget_limit) VALUES
        ('Salary', 'income', '💰', '#34d399', NULL),
        ('Freelance', 'income', '💻', '#06b6d4', NULL),
        ('Investments', 'income', '📈', '#fbbf24', NULL),
        ('Housing', 'expense', '🏠', '#6366f1', 1800.00),
        ('Transport', 'expense', '🚗', '#8b5cf6', 600.00),
        ('Food & Dining', 'expense', '🍽️', '#f59e0b', 800.00),
        ('Shopping', 'expense', '🛍️', '#f472b6', 500.00),
        ('Utilities', 'expense', '⚡', '#06b6d4', 300.00),
        ('Entertainment', 'expense', '🎬', '#ef4444', 200.00),
        ('Health', 'expense', '❤️', '#10b981', 250.00),
        ('Subscriptions', 'expense', '📱', '#a855f7', 150.00),
        ('Education', 'expense', '📚', '#3b82f6', 100.00)
      RETURNING id, name
    `);
    const catMap = {};
    categories.rows.forEach(r => catMap[r.name] = r.id);

    // ── Transactions (last 3 months) ──
    const txData = [];
    const months = [
      { year: 2025, month: 12 },
      { year: 2026, month: 1 },
      { year: 2026, month: 2 },
    ];

    for (const { year, month } of months) {
      const m = String(month).padStart(2, '0');
      // Income
      txData.push(`('${acctMap['Main Checking']}', '${catMap['Salary']}', 'income', 4225.00, 'Payroll Deposit', '${year}-${m}-01')`);
      txData.push(`('${acctMap['Main Checking']}', '${catMap['Salary']}', 'income', 4225.00, 'Payroll Deposit', '${year}-${m}-15')`);
      // Expenses
      txData.push(`('${acctMap['Main Checking']}', '${catMap['Housing']}', 'expense', 1450.00, 'Monthly Rent', '${year}-${m}-01')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Food & Dining']}', 'expense', 87.34, 'Whole Foods Market', '${year}-${m}-03')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Transport']}', 'expense', 52.10, 'Shell Gas Station', '${year}-${m}-05')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Shopping']}', 'expense', 124.50, 'Uniqlo Online', '${year}-${m}-07')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Food & Dining']}', 'expense', 6.80, 'Blue Bottle Coffee', '${year}-${m}-08')`);
      txData.push(`('${acctMap['Main Checking']}', '${catMap['Utilities']}', 'expense', 124.00, 'Electric Bill', '${year}-${m}-10')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Entertainment']}', 'expense', 42.00, 'AMC Movie Theater', '${year}-${m}-12')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Food & Dining']}', 'expense', 156.20, 'Restaurant Week', '${year}-${m}-14')`);
      txData.push(`('${acctMap['Main Checking']}', '${catMap['Subscriptions']}', 'expense', 32.00, 'Streaming Services', '${year}-${m}-16')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Health']}', 'expense', 45.00, 'Pharmacy', '${year}-${m}-18')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Shopping']}', 'expense', 89.99, 'Amazon Order', '${year}-${m}-20')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Transport']}', 'expense', 48.50, 'Uber Rides', '${year}-${m}-22')`);
      txData.push(`('${acctMap['Main Checking']}', '${catMap['Subscriptions']}', 'expense', 55.00, 'Gym Membership', '${year}-${m}-24')`);
      txData.push(`('${acctMap['Visa Platinum']}', '${catMap['Food & Dining']}', 'expense', 72.30, 'Trader Joe''s', '${year}-${m}-25')`);
      // Freelance income (some months)
      if (month !== 12) {
        txData.push(`('${acctMap['Main Checking']}', '${catMap['Freelance']}', 'income', 850.00, 'Freelance Project', '${year}-${m}-20')`);
      }
    }

    await client.query(`
      INSERT INTO transactions (account_id, category_id, type, amount, description, date) VALUES
      ${txData.join(',\n')}
    `);

    // ── Budgets (Feb 2026) ──
    await client.query(`
      INSERT INTO budgets (category_id, amount, month, year) VALUES
        ('${catMap['Housing']}', 1800.00, 2, 2026),
        ('${catMap['Transport']}', 600.00, 2, 2026),
        ('${catMap['Food & Dining']}', 800.00, 2, 2026),
        ('${catMap['Shopping']}', 500.00, 2, 2026),
        ('${catMap['Utilities']}', 300.00, 2, 2026),
        ('${catMap['Entertainment']}', 200.00, 2, 2026),
        ('${catMap['Health']}', 250.00, 2, 2026),
        ('${catMap['Subscriptions']}', 150.00, 2, 2026),
        ('${catMap['Education']}', 100.00, 2, 2026)
    `);

    // ── Goals ──
    await client.query(`
      INSERT INTO goals (name, icon, target_amount, current_amount, target_date, color, priority) VALUES
        ('House Down Payment', '🏠', 60000.00, 42000.00, '2027-12-31', '#34d399', 1),
        ('New Car Fund', '🚗', 25000.00, 11200.00, '2027-06-30', '#6366f1', 2),
        ('Japan Vacation', '🌴', 5000.00, 3800.00, '2026-09-15', '#fbbf24', 3),
        ('Emergency Fund', '🛡️', 20000.00, 18500.00, NULL, '#f87171', 0)
    `);

    // ── Bills ──
    await client.query(`
      INSERT INTO bills (name, amount, due_date, frequency, icon, is_autopay, category_id) VALUES
        ('Monthly Rent', 1450.00, '2026-02-15', 'monthly', '🏠', true, '${catMap['Housing']}'),
        ('Electric Bill', 124.00, '2026-02-18', 'monthly', '⚡', false, '${catMap['Utilities']}'),
        ('Phone Plan', 85.00, '2026-02-22', 'monthly', '📱', true, '${catMap['Subscriptions']}'),
        ('Streaming Bundle', 32.00, '2026-02-24', 'monthly', '🎬', true, '${catMap['Subscriptions']}'),
        ('Gym Membership', 55.00, '2026-03-01', 'monthly', '🏋️', true, '${catMap['Health']}'),
        ('Car Insurance', 148.00, '2026-03-05', 'monthly', '🚗', false, '${catMap['Transport']}'),
        ('Student Loan', 380.00, '2026-03-10', 'monthly', '📚', true, '${catMap['Education']}')
    `);

    // ── Investments ──
    await client.query(`
      INSERT INTO investments (ticker, name, shares, avg_cost, current_price, asset_type, account_id) VALUES
        ('VOO', 'Vanguard S&P 500 ETF', 52, 420.50, 545.00, 'etf', '${acctMap['Brokerage']}'),
        ('QQQ', 'Invesco Nasdaq 100 ETF', 38, 380.20, 521.58, 'etf', '${acctMap['Brokerage']}'),
        ('VTI', 'Vanguard Total Market ETF', 65, 198.00, 253.54, 'etf', '${acctMap['Brokerage']}'),
        ('AAPL', 'Apple Inc.', 30, 172.30, 256.67, 'stock', '${acctMap['Brokerage']}')
    `);

    // ── Retirement Profile ──
    await client.query(`
      INSERT INTO retirement_profiles
        (current_age, retirement_age, current_savings, monthly_contribution,
         expected_return, inflation_rate, desired_monthly_income, social_security_estimate)
      VALUES (32, 65, 72340.00, 1200.00, 7.00, 2.50, 6000.00, 1800.00)
    `);

    // ── Tax Entries (2 years) ──
    await client.query(`
      INSERT INTO tax_entries
        (tax_year, filing_status, w2_income, freelance_income, investment_income, other_income,
         retirement_contributions, student_loan_interest, hsa_contributions,
         deduction_type, itemized_deductions, tax_credits,
         federal_withheld, state_withheld, state_code)
      VALUES
        (2024, 'single', 98000.00, 12400.00, 3200.00, 0,
         6500.00, 2500.00, 3850.00,
         'standard', 0, 500.00,
         18200.00, 7400.00, 'CA'),
        (2025, 'single', 101500.00, 9600.00, 4100.00, 0,
         7000.00, 2200.00, 4150.00,
         'standard', 0, 500.00,
         19800.00, 8100.00, 'CA')
    `);

    // ── Properties ──
    await client.query(`
      INSERT INTO properties
        (name, address, property_type, purchase_price, current_value, purchase_date,
         mortgage_account_id, monthly_rent, monthly_expenses, color, notes)
      VALUES
        ('Primary Residence', '123 Oak Street, Austin, TX 78701', 'single_family',
         425000.00, 510000.00, '2019-06-15',
         '${acctMap['Primary Home Mortgage']}', 0, 1200.00, '#6366f1',
         'Primary home. Expenses include HOA, insurance, maintenance.'),
        ('Maple Ave Rental', '456 Maple Ave, Austin, TX 78702', 'single_family',
         250000.00, 298000.00, '2021-03-01',
         '${acctMap['Rental Property Mortgage']}', 2200.00, 650.00, '#f59e0b',
         'Single-family rental property. Leased to long-term tenant.')
    `);

    // ── Net Worth Snapshots (12 months) ──
    const nwData = [
      { date: '2025-03-01', assets: 148000, liabilities: 38000 },
      { date: '2025-04-01', assets: 151000, liabilities: 37200 },
      { date: '2025-05-01', assets: 153500, liabilities: 36400 },
      { date: '2025-06-01', assets: 157000, liabilities: 35800 },
      { date: '2025-07-01', assets: 160000, liabilities: 35200 },
      { date: '2025-08-01', assets: 162500, liabilities: 34600 },
      { date: '2025-09-01', assets: 166000, liabilities: 34000 },
      { date: '2025-10-01', assets: 170000, liabilities: 33500 },
      { date: '2025-11-01', assets: 175000, liabilities: 33000 },
      { date: '2025-12-01', assets: 180000, liabilities: 32500 },
      { date: '2026-01-01', assets: 185500, liabilities: 32000 },
      { date: '2026-02-01', assets: 191510, liabilities: 31980 },
    ];
    const nwValues = nwData.map(d => `(${d.assets}, ${d.liabilities}, ${d.assets - d.liabilities}, '${d.date}')`).join(',\n');
    await client.query(`INSERT INTO net_worth_snapshots (total_assets, total_liabilities, net_worth, snapshot_date) VALUES ${nwValues}`);

    await client.query('COMMIT');
    console.log('✅ Database seeded successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', err.message);
    console.error(err.stack);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
