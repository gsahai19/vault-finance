const router = require('express').Router();
const pool = require('../db/pool');

router.get('/', async (req, res, next) => {
  try {
    const { upcoming } = req.query;
    let query = `
      SELECT b.*, c.name as category_name
      FROM bills b
      LEFT JOIN categories c ON b.category_id = c.id
    `;
    if (upcoming === 'true') {
      query += ` WHERE b.due_date >= CURRENT_DATE AND b.is_paid = false ORDER BY b.due_date ASC`;
    } else {
      query += ` ORDER BY b.due_date ASC`;
    }
    const { rows } = await pool.query(query);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, amount, due_date, frequency, category_id, icon, is_autopay } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO bills (name, amount, due_date, frequency, category_id, icon, is_autopay)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [name, amount, due_date, frequency, category_id, icon || '📄', is_autopay || false]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, amount, due_date, frequency, icon, is_autopay, is_paid } = req.body;
    const { rows } = await pool.query(
      `UPDATE bills SET name = COALESCE($1, name), amount = COALESCE($2, amount),
       due_date = COALESCE($3, due_date), frequency = COALESCE($4, frequency),
       icon = COALESCE($5, icon), is_autopay = COALESCE($6, is_autopay),
       is_paid = COALESCE($7, is_paid) WHERE id = $8 RETURNING *`,
      [name, amount, due_date, frequency, icon, is_autopay, is_paid, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Bill not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM bills WHERE id = $1', [req.params.id]);
    res.json({ message: 'Bill deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
