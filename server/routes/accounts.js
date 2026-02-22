const router = require('express').Router();
const pool = require('../db/pool');

// GET all accounts
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM accounts WHERE is_active = true ORDER BY type, name'
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// GET single account
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM accounts WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Account not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// POST create account
router.post('/', async (req, res, next) => {
  try {
    const { name, type, institution, balance, currency, color } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO accounts (name, type, institution, balance, currency, color)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [name, type, institution, balance || 0, currency || 'USD', color || '#34d399']
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

// PUT update account
router.put('/:id', async (req, res, next) => {
  try {
    const { name, type, institution, balance, color, is_active } = req.body;
    const { rows } = await pool.query(
      `UPDATE accounts SET name = COALESCE($1, name), type = COALESCE($2, type),
       institution = COALESCE($3, institution), balance = COALESCE($4, balance),
       color = COALESCE($5, color), is_active = COALESCE($6, is_active),
       updated_at = NOW() WHERE id = $7 RETURNING *`,
      [name, type, institution, balance, color, is_active, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Account not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// DELETE account (soft delete)
router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('UPDATE accounts SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ message: 'Account deactivated' });
  } catch (err) { next(err); }
});

module.exports = router;
