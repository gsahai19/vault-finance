const router = require('express').Router();
const pool = require('../db/pool');

router.get('/', async (req, res, next) => {
  try {
    const { type } = req.query;
    let query = 'SELECT * FROM categories';
    const params = [];
    if (type) { query += ' WHERE type = $1'; params.push(type); }
    query += ' ORDER BY type, name';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, type, icon, color, budget_limit, parent_id } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO categories (name, type, icon, color, budget_limit, parent_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name, type, icon || '📁', color || '#64748b', budget_limit, parent_id]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, icon, color, budget_limit } = req.body;
    const { rows } = await pool.query(
      `UPDATE categories SET name = COALESCE($1, name), icon = COALESCE($2, icon),
       color = COALESCE($3, color), budget_limit = COALESCE($4, budget_limit)
       WHERE id = $5 RETURNING *`,
      [name, icon, color, budget_limit, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Category not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM categories WHERE id = $1', [req.params.id]);
    res.json({ message: 'Category deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
