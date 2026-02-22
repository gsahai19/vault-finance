import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import Panel from '../components/Panel';
import Modal from '../components/Modal';
import { fetchTaxEntries, createTaxEntry, updateTaxEntry, deleteTaxEntry } from '../api';
import './TaxPlanner.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
const fmtFull = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const pct = (n) => parseFloat(n).toFixed(1) + '%';

// ── 2024 US Federal Tax Brackets (Single / MFJ / MFS / HoH) ──────────────
const BRACKETS = {
  single: [
    { rate: 0.10, min: 0,       max: 11600 },
    { rate: 0.12, min: 11600,   max: 47150 },
    { rate: 0.22, min: 47150,   max: 100525 },
    { rate: 0.24, min: 100525,  max: 191950 },
    { rate: 0.32, min: 191950,  max: 243725 },
    { rate: 0.35, min: 243725,  max: 609350 },
    { rate: 0.37, min: 609350,  max: Infinity },
  ],
  married_joint: [
    { rate: 0.10, min: 0,       max: 23200 },
    { rate: 0.12, min: 23200,   max: 94300 },
    { rate: 0.22, min: 94300,   max: 201050 },
    { rate: 0.24, min: 201050,  max: 383900 },
    { rate: 0.32, min: 383900,  max: 487450 },
    { rate: 0.35, min: 487450,  max: 731200 },
    { rate: 0.37, min: 731200,  max: Infinity },
  ],
  married_separate: [
    { rate: 0.10, min: 0,       max: 11600 },
    { rate: 0.12, min: 11600,   max: 47150 },
    { rate: 0.22, min: 47150,   max: 100525 },
    { rate: 0.24, min: 100525,  max: 191950 },
    { rate: 0.32, min: 191950,  max: 243725 },
    { rate: 0.35, min: 243725,  max: 365600 },
    { rate: 0.37, min: 365600,  max: Infinity },
  ],
  head_of_household: [
    { rate: 0.10, min: 0,       max: 16550 },
    { rate: 0.12, min: 16550,   max: 63100 },
    { rate: 0.22, min: 63100,   max: 100500 },
    { rate: 0.24, min: 100500,  max: 191950 },
    { rate: 0.32, min: 191950,  max: 243700 },
    { rate: 0.35, min: 243700,  max: 609350 },
    { rate: 0.37, min: 609350,  max: Infinity },
  ],
};

const STANDARD_DEDUCTION = {
  single: 14600, married_joint: 29200, married_separate: 14600, head_of_household: 21900,
};

const FILING_LABELS = {
  single: 'Single', married_joint: 'Married Filing Jointly',
  married_separate: 'Married Filing Separately', head_of_household: 'Head of Household',
};

function calcTax(entry) {
  const e = entry;
  const grossIncome = [e.w2_income, e.freelance_income, e.investment_income, e.other_income]
    .reduce((s, v) => s + parseFloat(v || 0), 0);

  // Above-the-line adjustments
  const adjustments = [e.retirement_contributions, e.student_loan_interest, e.hsa_contributions]
    .reduce((s, v) => s + parseFloat(v || 0), 0);
  const agi = Math.max(0, grossIncome - adjustments);

  // Deduction
  const stdDed = STANDARD_DEDUCTION[e.filing_status] || STANDARD_DEDUCTION.single;
  const itemized = parseFloat(e.itemized_deductions || 0);
  const deduction = e.deduction_type === 'itemized' ? Math.max(itemized, stdDed) : stdDed;
  const taxableIncome = Math.max(0, agi - deduction);

  // Bracket tax
  const brackets = BRACKETS[e.filing_status] || BRACKETS.single;
  let federalTax = 0;
  let marginalRate = 0;
  for (const b of brackets) {
    if (taxableIncome > b.min) {
      const taxed = Math.min(taxableIncome, b.max) - b.min;
      federalTax += taxed * b.rate;
      marginalRate = b.rate;
    }
  }

  // Self-employment tax on freelance (15.3%, half deductible)
  const seTax = parseFloat(e.freelance_income || 0) * 0.9235 * 0.153;
  const seDeduction = seTax / 2;

  // Credits
  const credits = parseFloat(e.tax_credits || 0);
  const totalFederal = Math.max(0, federalTax + seTax - credits);
  const effectiveRate = grossIncome > 0 ? (totalFederal / grossIncome * 100) : 0;

  const federalWithheld = parseFloat(e.federal_withheld || 0);
  const stateWithheld = parseFloat(e.state_withheld || 0);
  const refundOrOwed = federalWithheld - totalFederal;

  return {
    grossIncome, adjustments, agi, deduction, taxableIncome,
    federalTax, seTax, seDeduction, credits, totalFederal,
    effectiveRate, marginalRate, refundOrOwed, stateWithheld,
    stdDed, itemized,
  };
}

const EMPTY_FORM = {
  tax_year: new Date().getFullYear() - 1,
  filing_status: 'single',
  w2_income: '', freelance_income: '0', investment_income: '0', other_income: '0',
  retirement_contributions: '0', student_loan_interest: '0', hsa_contributions: '0',
  deduction_type: 'standard', itemized_deductions: '0', tax_credits: '0',
  federal_withheld: '', state_withheld: '0', state_code: 'CA',
};

function CollapsibleSection({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="tax-form-section">
      <button type="button" className="tax-section-toggle" onClick={() => setOpen(o => !o)}>
        <span>{title}</span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && <div className="tax-section-body">{children}</div>}
    </div>
  );
}

export default function TaxPlanner() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    try {
      const data = await fetchTaxEntries();
      setEntries(data);
      if (data.length && !selectedYear) setSelectedYear(data[0].tax_year);
    } catch (err) {
      console.error('Failed to load tax entries:', err);
      setEntries([]);
    } finally { setLoading(false); }
  }, [selectedYear]);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (entry) => {
    setEditingId(entry.id);
    setForm({
      tax_year: entry.tax_year,
      filing_status: entry.filing_status,
      w2_income: entry.w2_income,
      freelance_income: entry.freelance_income,
      investment_income: entry.investment_income,
      other_income: entry.other_income,
      retirement_contributions: entry.retirement_contributions,
      student_loan_interest: entry.student_loan_interest,
      hsa_contributions: entry.hsa_contributions,
      deduction_type: entry.deduction_type,
      itemized_deductions: entry.itemized_deductions,
      tax_credits: entry.tax_credits,
      federal_withheld: entry.federal_withheld,
      state_withheld: entry.state_withheld,
      state_code: entry.state_code,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      tax_year: parseInt(form.tax_year),
      filing_status: form.filing_status,
      w2_income: parseFloat(form.w2_income) || 0,
      freelance_income: parseFloat(form.freelance_income) || 0,
      investment_income: parseFloat(form.investment_income) || 0,
      other_income: parseFloat(form.other_income) || 0,
      retirement_contributions: parseFloat(form.retirement_contributions) || 0,
      student_loan_interest: parseFloat(form.student_loan_interest) || 0,
      hsa_contributions: parseFloat(form.hsa_contributions) || 0,
      deduction_type: form.deduction_type,
      itemized_deductions: parseFloat(form.itemized_deductions) || 0,
      tax_credits: parseFloat(form.tax_credits) || 0,
      federal_withheld: parseFloat(form.federal_withheld) || 0,
      state_withheld: parseFloat(form.state_withheld) || 0,
      state_code: form.state_code,
    };
    if (editingId) {
      await updateTaxEntry(editingId, payload);
    } else {
      await createTaxEntry(payload);
    }
    setShowModal(false);
    setSelectedYear(payload.tax_year);
    setEntries([]); // reset to trigger reload
    load();
  };

  const handleDelete = async (id, year) => {
    await deleteTaxEntry(id);
    if (selectedYear === year) setSelectedYear(null);
    load();
  };

  const f = (k) => e => setForm({ ...form, [k]: e.target.value });

  if (loading) return <div className="loading-state">Loading tax data...</div>;

  const selected = entries.find(e => e.tax_year === selectedYear);
  const calc = selected ? calcTax(selected) : null;
  const isRefund = calc && calc.refundOrOwed >= 0;

  return (
    <div>
      {/* Header */}
      <div className="tax-header">
        <div>
          <h1 className="tax-title">Tax Planner</h1>
          <p className="tax-sub">Federal tax estimates · {entries.length} tax {entries.length === 1 ? 'year' : 'years'} on record</p>
        </div>
        <button className="btn btn-accent" onClick={openAdd}><Plus size={16} /> Add Tax Year</button>
      </div>

      {entries.length === 0 ? (
        <div className="tax-empty">
          <FileText size={48} style={{ marginBottom: 16, opacity: 0.3 }} />
          <p>No tax data yet. Click "Add Tax Year" to get started.</p>
        </div>
      ) : (
        <>
          {/* Year selector tabs */}
          <div className="tax-year-tabs">
            {entries.map(e => (
              <button
                key={e.tax_year}
                className={`tax-year-tab ${selectedYear === e.tax_year ? 'active' : ''}`}
                onClick={() => setSelectedYear(e.tax_year)}
              >
                {e.tax_year}
              </button>
            ))}
          </div>

          {calc && selected && (
            <>
              {/* Refund / Owed banner */}
              <div className={`tax-banner ${isRefund ? 'refund' : 'owed'}`}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                    {isRefund ? 'Estimated Federal Refund' : 'Estimated Federal Tax Owed'}
                  </div>
                  <div className="tax-banner-amount">
                    {isRefund ? '' : '-'}{fmt(Math.abs(calc.refundOrOwed))}
                  </div>
                </div>
                <div className="tax-banner-sub">
                  Total federal tax: {fmt(calc.totalFederal)} &middot;
                  Effective rate: {pct(calc.effectiveRate)} &middot;
                  Marginal bracket: {Math.round(calc.marginalRate * 100)}% &middot;
                  Filing: {FILING_LABELS[selected.filing_status]}
                </div>
                <div className="tax-banner-actions">
                  <button className="btn" onClick={() => openEdit(selected)}><Pencil size={14} /> Edit</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(selected.id, selected.tax_year)}><Trash2 size={14} /></button>
                </div>
              </div>

              {/* Stat cards */}
              <div className="tax-stats-grid">
                <div className="tax-stat">
                  <div className="tax-stat-label">Gross Income</div>
                  <div className="tax-stat-value">{fmt(calc.grossIncome)}</div>
                  <div className="tax-stat-sub">Before adjustments</div>
                </div>
                <div className="tax-stat">
                  <div className="tax-stat-label">Adjusted Gross Income</div>
                  <div className="tax-stat-value">{fmt(calc.agi)}</div>
                  <div className="tax-stat-sub">After {fmt(calc.adjustments)} in adjustments</div>
                </div>
                <div className="tax-stat">
                  <div className="tax-stat-label">Taxable Income</div>
                  <div className="tax-stat-value">{fmt(calc.taxableIncome)}</div>
                  <div className="tax-stat-sub">After {fmt(calc.deduction)} deduction</div>
                </div>
                <div className="tax-stat">
                  <div className="tax-stat-label">Total Federal Tax</div>
                  <div className="tax-stat-value">{fmt(calc.totalFederal)}</div>
                  <div className="tax-stat-sub">{pct(calc.effectiveRate)} effective rate</div>
                </div>
              </div>

              {/* Main grid: calculation breakdown + year-over-year */}
              <div className="tax-main-grid">
                {/* Calculation waterfall */}
                <Panel title="Tax Calculation Breakdown" tag={`Tax Year ${selected.tax_year}`}>
                  <div className="tax-calc-rows">
                    <div className="tax-calc-row tax-calc-section"><span>Income</span></div>
                    <div className="tax-calc-row"><span>W-2 / Salary</span><span>{fmt(selected.w2_income)}</span></div>
                    {parseFloat(selected.freelance_income) > 0 && <div className="tax-calc-row"><span>Freelance / 1099</span><span>{fmt(selected.freelance_income)}</span></div>}
                    {parseFloat(selected.investment_income) > 0 && <div className="tax-calc-row"><span>Investment Income</span><span>{fmt(selected.investment_income)}</span></div>}
                    {parseFloat(selected.other_income) > 0 && <div className="tax-calc-row"><span>Other Income</span><span>{fmt(selected.other_income)}</span></div>}
                    <div className="tax-calc-row tax-calc-total"><span>Gross Income</span><span>{fmt(calc.grossIncome)}</span></div>

                    <div className="tax-calc-row tax-calc-section"><span>Adjustments</span></div>
                    {parseFloat(selected.retirement_contributions) > 0 && <div className="tax-calc-row tax-calc-deduct"><span>Retirement Contributions</span><span>-{fmt(selected.retirement_contributions)}</span></div>}
                    {parseFloat(selected.student_loan_interest) > 0 && <div className="tax-calc-row tax-calc-deduct"><span>Student Loan Interest</span><span>-{fmt(selected.student_loan_interest)}</span></div>}
                    {parseFloat(selected.hsa_contributions) > 0 && <div className="tax-calc-row tax-calc-deduct"><span>HSA Contributions</span><span>-{fmt(selected.hsa_contributions)}</span></div>}
                    {parseFloat(selected.freelance_income) > 0 && <div className="tax-calc-row tax-calc-deduct"><span>SE Tax Deduction (½)</span><span>-{fmt(calc.seDeduction)}</span></div>}
                    <div className="tax-calc-row tax-calc-total"><span>Adjusted Gross Income</span><span>{fmt(calc.agi)}</span></div>

                    <div className="tax-calc-row tax-calc-section"><span>Deduction</span></div>
                    <div className="tax-calc-row tax-calc-deduct">
                      <span>{selected.deduction_type === 'itemized' ? 'Itemized' : 'Standard'} Deduction</span>
                      <span>-{fmt(calc.deduction)}</span>
                    </div>
                    <div className="tax-calc-row tax-calc-total"><span>Taxable Income</span><span>{fmt(calc.taxableIncome)}</span></div>

                    <div className="tax-calc-row tax-calc-section"><span>Tax</span></div>
                    <div className="tax-calc-row"><span>Federal Income Tax</span><span>{fmt(calc.federalTax)}</span></div>
                    {parseFloat(selected.freelance_income) > 0 && <div className="tax-calc-row"><span>Self-Employment Tax</span><span>{fmt(calc.seTax)}</span></div>}
                    {parseFloat(selected.tax_credits) > 0 && <div className="tax-calc-row tax-calc-deduct"><span>Tax Credits</span><span>-{fmt(selected.tax_credits)}</span></div>}
                    <div className="tax-calc-row tax-calc-total tax-calc-final"><span>Total Federal Tax</span><span>{fmt(calc.totalFederal)}</span></div>

                    <div className="tax-calc-row tax-calc-section"><span>Withholding & Result</span></div>
                    <div className="tax-calc-row"><span>Federal Withheld</span><span>{fmt(selected.federal_withheld)}</span></div>
                    <div className={`tax-calc-row tax-calc-total ${isRefund ? 'refund-row' : 'owed-row'}`}>
                      <span>{isRefund ? 'Estimated Refund' : 'Estimated Amount Owed'}</span>
                      <span>{isRefund ? '+' : '-'}{fmt(Math.abs(calc.refundOrOwed))}</span>
                    </div>
                  </div>
                </Panel>

                {/* Right col: bracket + tips */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Tax bracket visualizer */}
                  <Panel title="Tax Bracket Breakdown">
                    <div className="tax-calc-rows">
                      {(BRACKETS[selected.filing_status] || BRACKETS.single).map((b, i) => {
                        const taxed = Math.max(0, Math.min(calc.taxableIncome, b.max) - b.min);
                        if (taxed <= 0) return null;
                        const bracketTax = taxed * b.rate;
                        return (
                          <div className="tax-calc-row" key={i}>
                            <span style={{ color: 'var(--text-muted)' }}>{Math.round(b.rate * 100)}% bracket</span>
                            <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{fmt(taxed)} × {Math.round(b.rate * 100)}%</span>
                            <span>{fmt(bracketTax)}</span>
                          </div>
                        );
                      })}
                      <div className="tax-calc-row tax-calc-total">
                        <span>Total Income Tax</span><span>{fmt(calc.federalTax)}</span>
                      </div>
                    </div>
                  </Panel>

                  {/* Tax-saving tips */}
                  <Panel title="Tax-Saving Opportunities">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {parseFloat(selected.retirement_contributions) < 23000 && (
                        <TaxTip
                          color="var(--accent)"
                          title="Maximize 401(k)"
                          desc={`You've contributed ${fmt(selected.retirement_contributions)}. The 2024 limit is $23,000 — adding ${fmt(23000 - parseFloat(selected.retirement_contributions))} more could save ${fmt((23000 - parseFloat(selected.retirement_contributions)) * calc.marginalRate)} in taxes.`}
                        />
                      )}
                      {parseFloat(selected.hsa_contributions) < 4150 && (
                        <TaxTip
                          color="var(--info)"
                          title="Fund Your HSA"
                          desc={`HSA limit is $4,150 (individual). You've contributed ${fmt(selected.hsa_contributions)}. Adding ${fmt(4150 - parseFloat(selected.hsa_contributions))} saves ${fmt((4150 - parseFloat(selected.hsa_contributions)) * calc.marginalRate)} in taxes.`}
                        />
                      )}
                      {selected.deduction_type === 'standard' && calc.itemized > calc.stdDed && (
                        <TaxTip
                          color="var(--warning)"
                          title="Consider Itemizing"
                          desc={`Your itemized deductions (${fmt(calc.itemized)}) exceed the standard deduction (${fmt(calc.stdDed)}), potentially saving ${fmt((calc.itemized - calc.stdDed) * calc.marginalRate)}.`}
                        />
                      )}
                      {parseFloat(selected.freelance_income) > 0 && (
                        <TaxTip
                          color="var(--pink)"
                          title="Track Business Expenses"
                          desc={`With ${fmt(selected.freelance_income)} in freelance income, deducting business expenses reduces your self-employment tax base.`}
                        />
                      )}
                      {calc.effectiveRate < calc.marginalRate * 100 * 0.8 && (
                        <TaxTip
                          color="var(--accent)"
                          title="You're Tax-Efficient"
                          desc={`Your effective rate (${pct(calc.effectiveRate)}) is well below your marginal bracket (${Math.round(calc.marginalRate * 100)}%). Good use of deductions and credits.`}
                        />
                      )}
                    </div>
                  </Panel>
                </div>
              </div>
            </>
          )}

          {/* Year-over-year comparison */}
          {entries.length > 1 && (
            <Panel title="Year-over-Year Comparison" tag={`${entries.length} years`} style={{ marginTop: 16 }}>
              <div className="tax-yoy-table">
                <div className="tax-yoy-header">
                  <span>Year</span><span>Gross Income</span><span>Taxable Income</span>
                  <span>Eff. Rate</span><span>Refund / Owed</span>
                </div>
                {entries.map(e => {
                  const c = calcTax(e);
                  const ref = c.refundOrOwed >= 0;
                  return (
                    <div
                      key={e.tax_year}
                      className={`tax-yoy-row ${selectedYear === e.tax_year ? 'active' : ''}`}
                      onClick={() => setSelectedYear(e.tax_year)}
                    >
                      <span className="tax-yoy-year">{e.tax_year}</span>
                      <span>{fmt(c.grossIncome)}</span>
                      <span>{fmt(c.taxableIncome)}</span>
                      <span>{pct(c.effectiveRate)}</span>
                      <span className={ref ? 'tax-refund' : 'tax-owed'}>
                        {ref ? '+' : '-'}{fmt(Math.abs(c.refundOrOwed))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}
        </>
      )}

      {/* Add / Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingId ? `Edit ${form.tax_year} Tax Return` : 'Add Tax Year'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tax Year</label>
              <input className="form-input" type="number" min="2010" max="2030" required value={form.tax_year} onChange={f('tax_year')} />
            </div>
            <div className="form-group">
              <label className="form-label">Filing Status</label>
              <select className="form-select" value={form.filing_status} onChange={f('filing_status')}>
                {Object.entries(FILING_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>

          <CollapsibleSection title="💰 Income" defaultOpen>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">W-2 / Salary</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.w2_income} onChange={f('w2_income')} />
              </div>
              <div className="form-group">
                <label className="form-label">Freelance / 1099</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.freelance_income} onChange={f('freelance_income')} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Investment Income</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.investment_income} onChange={f('investment_income')} />
              </div>
              <div className="form-group">
                <label className="form-label">Other Income</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.other_income} onChange={f('other_income')} />
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="📉 Adjustments (Above-the-line)">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">401(k) / IRA Contributions</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.retirement_contributions} onChange={f('retirement_contributions')} />
              </div>
              <div className="form-group">
                <label className="form-label">Student Loan Interest</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.student_loan_interest} onChange={f('student_loan_interest')} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">HSA Contributions</label>
              <input className="form-input" type="number" step="0.01" min="0" value={form.hsa_contributions} onChange={f('hsa_contributions')} />
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="🧾 Deductions & Credits">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Deduction Type</label>
                <select className="form-select" value={form.deduction_type} onChange={f('deduction_type')}>
                  <option value="standard">Standard</option>
                  <option value="itemized">Itemized</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Itemized Deductions</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.itemized_deductions} onChange={f('itemized_deductions')} disabled={form.deduction_type === 'standard'} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Tax Credits (Child, Education, EV, etc.)</label>
              <input className="form-input" type="number" step="0.01" min="0" value={form.tax_credits} onChange={f('tax_credits')} />
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="🏦 Withholding">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Federal Withheld (W-2 Box 2)</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.federal_withheld} onChange={f('federal_withheld')} />
              </div>
              <div className="form-group">
                <label className="form-label">State Withheld</label>
                <input className="form-input" type="number" step="0.01" min="0" value={form.state_withheld} onChange={f('state_withheld')} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">State Code</label>
              <input className="form-input" placeholder="e.g. CA" maxLength={2} value={form.state_code} onChange={e => setForm({ ...form, state_code: e.target.value.toUpperCase() })} />
            </div>
          </CollapsibleSection>

          <button type="submit" className="btn btn-accent btn-full" style={{ marginTop: 12 }}>
            {editingId ? <><Pencil size={16} /> Update Tax Return</> : <><Plus size={16} /> Save Tax Year</>}
          </button>
        </form>
      </Modal>
    </div>
  );
}

function TaxTip({ color, title, desc }) {
  return (
    <div style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
      <div style={{ width: 3, borderRadius: 2, background: color, flexShrink: 0, minHeight: 40 }} />
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3 }}>{title}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{desc}</div>
      </div>
    </div>
  );
}
