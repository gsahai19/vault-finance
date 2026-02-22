const router = require('express').Router();
const pool = require('../db/pool');

// ── GET profile (returns the single profile, or defaults if none exists) ──
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM retirement_profiles ORDER BY created_at ASC LIMIT 1'
    );
    if (!rows.length) {
      return res.json({
        current_age: 30, retirement_age: 65, current_savings: 0,
        monthly_contribution: 0, expected_return: 7.00, inflation_rate: 2.50,
        desired_monthly_income: 5000, social_security_estimate: 0,
      });
    }
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// ── POST create profile ──
router.post('/', async (req, res, next) => {
  try {
    const {
      current_age, retirement_age, current_savings, monthly_contribution,
      expected_return, inflation_rate, desired_monthly_income, social_security_estimate,
    } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO retirement_profiles
         (current_age, retirement_age, current_savings, monthly_contribution,
          expected_return, inflation_rate, desired_monthly_income, social_security_estimate)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [current_age, retirement_age, current_savings, monthly_contribution,
       expected_return, inflation_rate, desired_monthly_income, social_security_estimate]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

// ── PUT update profile ──
router.put('/:id', async (req, res, next) => {
  try {
    const {
      current_age, retirement_age, current_savings, monthly_contribution,
      expected_return, inflation_rate, desired_monthly_income, social_security_estimate,
    } = req.body;
    const { rows } = await pool.query(
      `UPDATE retirement_profiles SET
         current_age = $1, retirement_age = $2, current_savings = $3,
         monthly_contribution = $4, expected_return = $5, inflation_rate = $6,
         desired_monthly_income = $7, social_security_estimate = $8, updated_at = NOW()
       WHERE id = $9 RETURNING *`,
      [current_age, retirement_age, current_savings, monthly_contribution,
       expected_return, inflation_rate, desired_monthly_income, social_security_estimate,
       req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Profile not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

module.exports = router;
