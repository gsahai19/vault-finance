const router = require('express').Router();
const pool = require('../db/pool');

// GET all active properties with calculated fields
router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        p.*,
        a.balance AS mortgage_balance,
        a.name AS mortgage_account_name,
        (p.current_value + COALESCE(a.balance, 0)) AS equity,
        (p.current_value - p.purchase_price) AS appreciation,
        CASE WHEN p.purchase_price > 0
          THEN ROUND(((p.current_value - p.purchase_price) / p.purchase_price * 100)::numeric, 2)
          ELSE 0 END AS appreciation_pct,
        (p.monthly_rent * 12) AS annual_rent,
        (p.monthly_expenses * 12) AS annual_expenses,
        ((p.monthly_rent - p.monthly_expenses) * 12) AS annual_noi,
        CASE WHEN p.current_value > 0 AND p.monthly_rent > 0
          THEN ROUND(((p.monthly_rent - p.monthly_expenses) * 12 / p.current_value * 100)::numeric, 2)
          ELSE 0 END AS cap_rate
      FROM properties p
      LEFT JOIN accounts a ON p.mortgage_account_id = a.id
      WHERE p.is_active = true
      ORDER BY p.created_at ASC
    `);
    res.json(result.rows);
  } catch (err) { next(err); }
});

// GET single property
router.get('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM properties WHERE id = $1 AND is_active = true',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Property not found' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// POST create property
router.post('/', async (req, res, next) => {
  try {
    const {
      name, address, property_type = 'single_family',
      purchase_price = 0, current_value = 0, purchase_date,
      mortgage_account_id, monthly_rent = 0, monthly_expenses = 0,
      color = '#34d399', notes
    } = req.body;

    const result = await pool.query(`
      INSERT INTO properties
        (name, address, property_type, purchase_price, current_value, purchase_date,
         mortgage_account_id, monthly_rent, monthly_expenses, color, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *
    `, [name, address, property_type, purchase_price, current_value,
        purchase_date || null, mortgage_account_id || null,
        monthly_rent, monthly_expenses, color, notes || null]);

    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
});

// PUT update property
router.put('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(`
      UPDATE properties SET
        name              = COALESCE($1, name),
        address           = COALESCE($2, address),
        property_type     = COALESCE($3, property_type),
        purchase_price    = COALESCE($4, purchase_price),
        current_value     = COALESCE($5, current_value),
        purchase_date     = COALESCE($6, purchase_date),
        mortgage_account_id = COALESCE($7, mortgage_account_id),
        monthly_rent      = COALESCE($8, monthly_rent),
        monthly_expenses  = COALESCE($9, monthly_expenses),
        color             = COALESCE($10, color),
        notes             = COALESCE($11, notes),
        updated_at        = NOW()
      WHERE id = $12 AND is_active = true
      RETURNING *
    `, [
      req.body.name, req.body.address, req.body.property_type,
      req.body.purchase_price, req.body.current_value, req.body.purchase_date || null,
      req.body.mortgage_account_id || null,
      req.body.monthly_rent, req.body.monthly_expenses,
      req.body.color, req.body.notes,
      req.params.id
    ]);
    if (!result.rows.length) return res.status(404).json({ error: 'Property not found' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
});

// DELETE (soft delete)
router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query(
      'UPDATE properties SET is_active = false, updated_at = NOW() WHERE id = $1',
      [req.params.id]
    );
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
