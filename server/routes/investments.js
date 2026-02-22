const router = require('express').Router();
const pool = require('../db/pool');

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT i.*, a.name as account_name,
        (i.shares * i.current_price) as market_value,
        (i.shares * i.current_price) - (i.shares * i.avg_cost) as total_gain,
        CASE WHEN i.avg_cost > 0
          THEN ROUND(((i.current_price - i.avg_cost) / i.avg_cost * 100)::numeric, 2)
          ELSE 0
        END as gain_pct
      FROM investments i
      LEFT JOIN accounts a ON i.account_id = a.id
      ORDER BY (i.shares * i.current_price) DESC
    `);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { ticker, name, shares, avg_cost, current_price, asset_type, account_id } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO investments (ticker, name, shares, avg_cost, current_price, asset_type, account_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [ticker, name, shares, avg_cost, current_price || avg_cost, asset_type || 'stock', account_id]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { ticker, name, shares, avg_cost, current_price, asset_type, account_id } = req.body;
    const { rows } = await pool.query(
      `UPDATE investments SET ticker = COALESCE($1, ticker), name = COALESCE($2, name),
       shares = COALESCE($3, shares), avg_cost = COALESCE($4, avg_cost),
       current_price = COALESCE($5, current_price), asset_type = COALESCE($6, asset_type),
       account_id = COALESCE($7, account_id), updated_at = NOW()
       WHERE id = $8 RETURNING *`,
      [ticker, name, shares, avg_cost, current_price, asset_type, account_id, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Investment not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM investments WHERE id = $1', [req.params.id]);
    res.json({ message: 'Investment deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
