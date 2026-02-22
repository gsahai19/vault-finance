const router = require('express').Router();
const pool = require('../db/pool');

// GET transactions with filters
router.get('/', async (req, res, next) => {
  try {
    const { type, category_id, account_id, start_date, end_date, limit = 50, offset = 0 } = req.query;
    let query = `
      SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color,
             a.name as account_name
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN accounts a ON t.account_id = a.id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (type) { query += ` AND t.type = $${idx++}`; params.push(type); }
    if (category_id) { query += ` AND t.category_id = $${idx++}`; params.push(category_id); }
    if (account_id) { query += ` AND t.account_id = $${idx++}`; params.push(account_id); }
    if (start_date) { query += ` AND t.date >= $${idx++}`; params.push(start_date); }
    if (end_date) { query += ` AND t.date <= $${idx++}`; params.push(end_date); }

    query += ` ORDER BY t.date DESC, t.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(parseInt(limit), parseInt(offset));

    const { rows } = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM transactions WHERE 1=1';
    const countParams = [];
    let ci = 1;
    if (type) { countQuery += ` AND type = $${ci++}`; countParams.push(type); }
    if (category_id) { countQuery += ` AND category_id = $${ci++}`; countParams.push(category_id); }
    if (account_id) { countQuery += ` AND account_id = $${ci++}`; countParams.push(account_id); }
    if (start_date) { countQuery += ` AND date >= $${ci++}`; countParams.push(start_date); }
    if (end_date) { countQuery += ` AND date <= $${ci++}`; countParams.push(end_date); }

    const countResult = await pool.query(countQuery, countParams);

    res.json({
      data: rows,
      total: parseInt(countResult.rows[0].count),
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (err) { next(err); }
});

// GET monthly summary
router.get('/summary/monthly', async (req, res, next) => {
  try {
    const { months = 8 } = req.query;
    const { rows } = await pool.query(`
      SELECT
        DATE_TRUNC('month', date) AS month,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expenses
      FROM transactions
      WHERE date >= NOW() - INTERVAL '${parseInt(months)} months'
      GROUP BY DATE_TRUNC('month', date)
      ORDER BY month ASC
    `);
    res.json(rows);
  } catch (err) { next(err); }
});

// POST create transaction
router.post('/', async (req, res, next) => {
  try {
    const { account_id, category_id, type, amount, description, notes, date, is_recurring } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO transactions (account_id, category_id, type, amount, description, notes, date, is_recurring)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [account_id, category_id, type, amount, description, notes, date || new Date(), is_recurring || false]
    );

    // Update account balance
    const balanceChange = type === 'income' ? amount : -amount;
    await pool.query('UPDATE accounts SET balance = balance + $1, updated_at = NOW() WHERE id = $2', [balanceChange, account_id]);

    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

// PUT update transaction
router.put('/:id', async (req, res, next) => {
  try {
    const { category_id, type, amount, description, notes, date } = req.body;
    const { rows } = await pool.query(
      `UPDATE transactions SET category_id = COALESCE($1, category_id),
       type = COALESCE($2, type), amount = COALESCE($3, amount),
       description = COALESCE($4, description), notes = COALESCE($5, notes),
       date = COALESCE($6, date), updated_at = NOW()
       WHERE id = $7 RETURNING *`,
      [category_id, type, amount, description, notes, date, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Transaction not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// DELETE transaction
router.delete('/:id', async (req, res, next) => {
  try {
    const tx = await pool.query('SELECT * FROM transactions WHERE id = $1', [req.params.id]);
    if (!tx.rows.length) return res.status(404).json({ error: 'Transaction not found' });

    const { account_id, type, amount } = tx.rows[0];
    const balanceChange = type === 'income' ? -amount : amount;
    await pool.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [balanceChange, account_id]);
    await pool.query('DELETE FROM transactions WHERE id = $1', [req.params.id]);

    res.json({ message: 'Transaction deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
