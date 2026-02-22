const router = require('express').Router();
const pool = require('../db/pool');

// GET budgets with actual spending for a month
router.get('/', async (req, res, next) => {
  try {
    const { month = new Date().getMonth() + 1, year = new Date().getFullYear() } = req.query;
    const { rows } = await pool.query(`
      SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color,
        COALESCE((
          SELECT SUM(t.amount) FROM transactions t
          WHERE t.category_id = b.category_id
            AND t.type = 'expense'
            AND EXTRACT(MONTH FROM t.date) = $1
            AND EXTRACT(YEAR FROM t.date) = $2
        ), 0) AS spent
      FROM budgets b
      JOIN categories c ON b.category_id = c.id
      WHERE b.month = $1 AND b.year = $2
      ORDER BY b.amount DESC
    `, [parseInt(month), parseInt(year)]);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { category_id, amount, month, year } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO budgets (category_id, amount, month, year)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (category_id, month, year) DO UPDATE SET amount = $2
       RETURNING *`,
      [category_id, amount, month, year]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM budgets WHERE id = $1', [req.params.id]);
    res.json({ message: 'Budget deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
