const router = require('express').Router();
const pool = require('../db/pool');

// GET all tax years
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM tax_entries ORDER BY tax_year DESC'
    );
    res.json(rows);
  } catch (err) { next(err); }
});

// GET single year
router.get('/:year', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM tax_entries WHERE tax_year = $1',
      [req.params.year]
    );
    if (!rows.length) return res.status(404).json({ error: 'Tax year not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// POST create entry for a year
router.post('/', async (req, res, next) => {
  try {
    const {
      tax_year, filing_status,
      w2_income, freelance_income, investment_income, other_income,
      retirement_contributions, student_loan_interest, hsa_contributions,
      deduction_type, itemized_deductions, tax_credits,
      federal_withheld, state_withheld, state_code,
    } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO tax_entries
         (tax_year, filing_status,
          w2_income, freelance_income, investment_income, other_income,
          retirement_contributions, student_loan_interest, hsa_contributions,
          deduction_type, itemized_deductions, tax_credits,
          federal_withheld, state_withheld, state_code)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [tax_year, filing_status,
       w2_income, freelance_income, investment_income, other_income,
       retirement_contributions, student_loan_interest, hsa_contributions,
       deduction_type, itemized_deductions, tax_credits,
       federal_withheld, state_withheld, state_code]
    );
    res.status(201).json(rows[0]);
  } catch (err) { next(err); }
});

// PUT update entry
router.put('/:id', async (req, res, next) => {
  try {
    const {
      tax_year, filing_status,
      w2_income, freelance_income, investment_income, other_income,
      retirement_contributions, student_loan_interest, hsa_contributions,
      deduction_type, itemized_deductions, tax_credits,
      federal_withheld, state_withheld, state_code,
    } = req.body;
    const { rows } = await pool.query(
      `UPDATE tax_entries SET
         tax_year=$1, filing_status=$2,
         w2_income=$3, freelance_income=$4, investment_income=$5, other_income=$6,
         retirement_contributions=$7, student_loan_interest=$8, hsa_contributions=$9,
         deduction_type=$10, itemized_deductions=$11, tax_credits=$12,
         federal_withheld=$13, state_withheld=$14, state_code=$15, updated_at=NOW()
       WHERE id=$16 RETURNING *`,
      [tax_year, filing_status,
       w2_income, freelance_income, investment_income, other_income,
       retirement_contributions, student_loan_interest, hsa_contributions,
       deduction_type, itemized_deductions, tax_credits,
       federal_withheld, state_withheld, state_code,
       req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Tax entry not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// DELETE entry
router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM tax_entries WHERE id = $1', [req.params.id]);
    res.json({ message: 'Tax entry deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
