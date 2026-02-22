const router = require('express').Router();
const pool = require('../db/pool');

router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM goals ORDER BY priority ASC, created_at ASC'
    );
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, icon, target_amount, current_amount, target_date, color, priority } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO goals (name, icon, target_amount, current_amount, target_date, color, priority)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [name, icon || '🎯', target_amount, current_amount || 0, target_date, color || '#34d399', priority || 0]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, icon, target_amount, current_amount, target_date, color, priority, is_completed } = req.body;
    const { rows } = await pool.query(
      `UPDATE goals SET name = COALESCE($1, name), icon = COALESCE($2, icon),
       target_amount = COALESCE($3, target_amount), current_amount = COALESCE($4, current_amount),
       target_date = COALESCE($5, target_date), color = COALESCE($6, color),
       priority = COALESCE($7, priority), is_completed = COALESCE($8, is_completed),
       updated_at = NOW() WHERE id = $9 RETURNING *`,
      [name, icon, target_amount, current_amount, target_date, color, priority, is_completed, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Goal not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM goals WHERE id = $1', [req.params.id]);
    res.json({ message: 'Goal deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
