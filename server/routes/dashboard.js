const router = require('express').Router();
const pool = require('../db/pool');

// GET complete dashboard data
router.get('/', async (req, res, next) => {
  try {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    // Run all queries in parallel
    const [
      accountsResult,
      monthlyIncomeResult,
      monthlyExpenseResult,
      recentTxResult,
      goalsResult,
      billsResult,
      investmentsResult,
      netWorthResult,
      monthlySummaryResult,
      spendingByCategoryResult,
      propertiesValueResult
    ] = await Promise.all([
      // Accounts summary
      pool.query('SELECT * FROM accounts WHERE is_active = true ORDER BY type, name'),

      // Current month income
      pool.query(`
        SELECT COALESCE(SUM(amount), 0) as total
        FROM transactions WHERE type = 'income'
        AND EXTRACT(MONTH FROM date) = $1 AND EXTRACT(YEAR FROM date) = $2
      `, [month, year]),

      // Current month expenses
      pool.query(`
        SELECT COALESCE(SUM(amount), 0) as total
        FROM transactions WHERE type = 'expense'
        AND EXTRACT(MONTH FROM date) = $1 AND EXTRACT(YEAR FROM date) = $2
      `, [month, year]),

      // Recent transactions
      pool.query(`
        SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color,
               a.name as account_name
        FROM transactions t
        LEFT JOIN categories c ON t.category_id = c.id
        LEFT JOIN accounts a ON t.account_id = a.id
        ORDER BY t.date DESC, t.created_at DESC LIMIT 10
      `),

      // Goals
      pool.query('SELECT * FROM goals WHERE is_completed = false ORDER BY priority ASC'),

      // Upcoming bills
      pool.query(`
        SELECT b.*, c.name as category_name FROM bills b
        LEFT JOIN categories c ON b.category_id = c.id
        WHERE b.due_date >= CURRENT_DATE AND b.is_paid = false
        ORDER BY b.due_date ASC LIMIT 8
      `),

      // Investments with gains
      pool.query(`
        SELECT i.*,
          (i.shares * i.current_price) as market_value,
          CASE WHEN i.avg_cost > 0
            THEN ROUND(((i.current_price - i.avg_cost) / i.avg_cost * 100)::numeric, 2)
            ELSE 0 END as gain_pct
        FROM investments i ORDER BY (i.shares * i.current_price) DESC
      `),

      // Net worth history
      pool.query('SELECT * FROM net_worth_snapshots ORDER BY snapshot_date ASC'),

      // Monthly income/expense summary (8 months)
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', date), 'Mon') AS month_label,
          EXTRACT(MONTH FROM date) AS month_num,
          EXTRACT(YEAR FROM date) AS year,
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expenses
        FROM transactions
        WHERE date >= NOW() - INTERVAL '8 months'
        GROUP BY DATE_TRUNC('month', date), month_label, month_num, year
        ORDER BY year, month_num
      `),

      // Spending by category (current month)
      pool.query(`
        SELECT c.name, c.icon, c.color,
          SUM(t.amount) as total,
          ROUND((SUM(t.amount) / NULLIF((SELECT SUM(amount) FROM transactions WHERE type = 'expense'
            AND EXTRACT(MONTH FROM date) = $1 AND EXTRACT(YEAR FROM date) = $2), 0) * 100)::numeric, 1) as pct
        FROM transactions t
        JOIN categories c ON t.category_id = c.id
        WHERE t.type = 'expense'
          AND EXTRACT(MONTH FROM t.date) = $1
          AND EXTRACT(YEAR FROM t.date) = $2
        GROUP BY c.name, c.icon, c.color
        ORDER BY total DESC
      `, [month, year]),

      // Properties total value
      pool.query(`SELECT COALESCE(SUM(current_value), 0) AS total FROM properties WHERE is_active = true`)
    ]);

    // Calculate totals
    const totalAssets = accountsResult.rows
      .filter(a => a.balance > 0)
      .reduce((sum, a) => sum + parseFloat(a.balance), 0);
    const totalLiabilities = accountsResult.rows
      .filter(a => a.balance < 0)
      .reduce((sum, a) => sum + Math.abs(parseFloat(a.balance)), 0);
    const totalInvestments = investmentsResult.rows
      .reduce((sum, i) => sum + parseFloat(i.market_value), 0);
    const totalPropertyValue = parseFloat(propertiesValueResult.rows[0].total);

    res.json({
      summary: {
        net_worth: (totalAssets + totalPropertyValue) - totalLiabilities,
        total_assets: totalAssets + totalPropertyValue,
        financial_assets: totalAssets,
        total_property_value: totalPropertyValue,
        total_liabilities: totalLiabilities,
        monthly_income: parseFloat(monthlyIncomeResult.rows[0].total),
        monthly_expenses: parseFloat(monthlyExpenseResult.rows[0].total),
        total_investments: totalInvestments,
      },
      accounts: accountsResult.rows,
      recent_transactions: recentTxResult.rows,
      goals: goalsResult.rows,
      upcoming_bills: billsResult.rows,
      investments: investmentsResult.rows,
      net_worth_history: netWorthResult.rows,
      monthly_summary: monthlySummaryResult.rows,
      spending_by_category: spendingByCategoryResult.rows,
    });
  } catch (err) { next(err); }
});

module.exports = router;
