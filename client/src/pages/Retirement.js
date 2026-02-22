import React, { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ReferenceLine,
} from 'recharts';
import { Settings, TrendingUp, Clock, DollarSign, ShieldCheck } from 'lucide-react';
import Panel from '../components/Panel';
import Modal from '../components/Modal';
import { fetchRetirement, createRetirement, updateRetirement } from '../api';
import './Retirement.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
const fmtFull = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

// ── Core FV calculator ──────────────────────────────────────────────────────
// Projects portfolio year-by-year using compound growth + monthly contributions
function projectPortfolio(profile) {
  const {
    current_age, retirement_age, current_savings,
    monthly_contribution, expected_return, inflation_rate,
  } = profile;

  const years = retirement_age - current_age;
  const annualReturn = parseFloat(expected_return) / 100;
  const annualInflation = parseFloat(inflation_rate) / 100;
  const monthlyReturn = annualReturn / 12;
  const data = [];

  let nominal = parseFloat(current_savings);
  const currentYear = new Date().getFullYear();

  for (let y = 0; y <= years; y++) {
    const age = current_age + y;
    const inflationFactor = Math.pow(1 + annualInflation, y);
    data.push({
      age,
      year: currentYear + y,
      nominal: Math.round(nominal),
      real: Math.round(nominal / inflationFactor),   // inflation-adjusted
      label: `Age ${age}`,
    });
    // Grow for next year: monthly compounding + monthly contributions
    for (let m = 0; m < 12; m++) {
      nominal = nominal * (1 + monthlyReturn) + parseFloat(monthly_contribution);
    }
  }
  return data;
}

// ── How much corpus is needed to sustain desired income ────────────────────
// Uses the 4% safe withdrawal rule adjusted for Social Security
function calcTargetCorpus(profile) {
  const monthlyNeeded = parseFloat(profile.desired_monthly_income)
    - parseFloat(profile.social_security_estimate);
  const annualNeeded = Math.max(0, monthlyNeeded) * 12;
  return annualNeeded / 0.04; // 4% rule
}

// ── Months of savings left at withdrawal rate ──────────────────────────────
function calcSustainability(corpus, profile) {
  const monthlyNeeded = parseFloat(profile.desired_monthly_income)
    - parseFloat(profile.social_security_estimate);
  if (monthlyNeeded <= 0) return Infinity;
  const monthlyReturn = parseFloat(profile.expected_return) / 100 / 12;
  // solve n = -ln(1 - (corpus * r / pmt)) / ln(1+r)
  const r = monthlyReturn;
  const pmt = monthlyNeeded;
  if (r === 0) return corpus / pmt;
  const inner = 1 - (corpus * r) / pmt;
  if (inner <= 0) return Infinity; // portfolio sustains indefinitely
  return -Math.log(inner) / Math.log(1 + r);
}

const DEFAULT_PROFILE = {
  current_age: 30, retirement_age: 65, current_savings: 0,
  monthly_contribution: 500, expected_return: 7, inflation_rate: 2.5,
  desired_monthly_income: 5000, social_security_estimate: 0,
};

export default function Retirement() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(DEFAULT_PROFILE);

  const load = useCallback(async () => {
    try {
      const data = await fetchRetirement();
      setProfile(data && data.current_age !== undefined ? data : DEFAULT_PROFILE);
    } catch (err) {
      console.error('Failed to load retirement profile:', err);
      setProfile(DEFAULT_PROFILE);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openEdit = () => {
    setForm({
      current_age: profile.current_age,
      retirement_age: profile.retirement_age,
      current_savings: profile.current_savings,
      monthly_contribution: profile.monthly_contribution,
      expected_return: profile.expected_return,
      inflation_rate: profile.inflation_rate,
      desired_monthly_income: profile.desired_monthly_income,
      social_security_estimate: profile.social_security_estimate,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      current_age: parseInt(form.current_age),
      retirement_age: parseInt(form.retirement_age),
      current_savings: parseFloat(form.current_savings),
      monthly_contribution: parseFloat(form.monthly_contribution),
      expected_return: parseFloat(form.expected_return),
      inflation_rate: parseFloat(form.inflation_rate),
      desired_monthly_income: parseFloat(form.desired_monthly_income),
      social_security_estimate: parseFloat(form.social_security_estimate),
    };
    if (profile && profile.id) {
      await updateRetirement(profile.id, payload);
    } else {
      await createRetirement(payload);
    }
    setShowModal(false);
    load();
  };

  if (loading) return <div className="loading-state">Loading retirement planner...</div>;

  // ── Derived calculations ───────────────────────────────────────────────────
  const projectionData = projectPortfolio(profile);
  const finalNominal = projectionData[projectionData.length - 1]?.nominal ?? 0;
  const finalReal = projectionData[projectionData.length - 1]?.real ?? 0;
  const targetCorpus = calcTargetCorpus(profile);
  const yearsToRetirement = parseInt(profile.retirement_age) - parseInt(profile.current_age);
  const onTrack = finalNominal >= targetCorpus;

  const sustainMonths = calcSustainability(finalNominal, profile);
  const sustainYears = sustainMonths === Infinity ? '∞' : Math.floor(sustainMonths / 12);
  const depletionAge = sustainMonths === Infinity
    ? '∞'
    : Math.round(parseInt(profile.retirement_age) + sustainMonths / 12);

  // Monthly contribution needed to hit target
  const r = parseFloat(profile.expected_return) / 100 / 12;
  const n = yearsToRetirement * 12;
  const fvCurrent = parseFloat(profile.current_savings) * Math.pow(1 + r, n);
  const remainingNeeded = Math.max(0, targetCorpus - fvCurrent);
  const requiredMonthly = r > 0
    ? remainingNeeded * r / (Math.pow(1 + r, n) - 1)
    : remainingNeeded / n;

  const gapPct = targetCorpus > 0 ? Math.min(100, (finalNominal / targetCorpus) * 100) : 100;

  // Milestone markers on chart
  const milestones = projectionData.filter(d =>
    [25, 50, 100, 250, 500, 1000].some(m => {
      const prev = projectionData[projectionData.indexOf(d) - 1];
      return prev && prev.nominal < m * 1000 && d.nominal >= m * 1000;
    })
  );

  const customTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="ret-tooltip">
        <div className="ret-tooltip-title">{label}</div>
        <div className="ret-tooltip-row"><span style={{ color: '#34d399' }}>Nominal</span><span>{fmt(payload[0]?.value)}</span></div>
        <div className="ret-tooltip-row"><span style={{ color: '#6366f1' }}>Real (today's $)</span><span>{fmt(payload[1]?.value)}</span></div>
      </div>
    );
  };

  return (
    <div>
      {/* Header */}
      <div className="ret-header">
        <div>
          <h1 className="ret-title">Retirement Planner</h1>
          <p className="ret-sub">Retiring at age {profile.retirement_age} &middot; {yearsToRetirement} years away</p>
        </div>
        <button className="btn btn-accent" onClick={openEdit}><Settings size={16} /> Edit Profile</button>
      </div>

      {/* On-track banner */}
      <div className={`ret-banner ${onTrack ? 'on-track' : 'off-track'}`}>
        <div className="ret-banner-icon">{onTrack ? <ShieldCheck size={22} /> : <TrendingUp size={22} />}</div>
        <div className="ret-banner-text">
          <strong>{onTrack ? "You're on track!" : "You need to save more"}</strong>
          <span>
            {onTrack
              ? `Projected ${fmt(finalNominal)} at retirement — ${fmt(finalNominal - targetCorpus)} above your target.`
              : `You're ${fmt(targetCorpus - finalNominal)} short of your ${fmt(targetCorpus)} target. Increase monthly contributions to ${fmt(requiredMonthly)}/mo.`}
          </span>
        </div>
      </div>

      {/* Stat cards row */}
      <div className="ret-stats-grid">
        <div className="ret-stat-card">
          <div className="ret-stat-icon" style={{ background: 'var(--accent-dim)', color: 'var(--accent)' }}><DollarSign size={18} /></div>
          <div className="ret-stat-body">
            <div className="ret-stat-label">Projected at Retirement</div>
            <div className="ret-stat-value">{fmt(finalNominal)}</div>
            <div className="ret-stat-sub">{fmt(finalReal)} in today's dollars</div>
          </div>
        </div>
        <div className="ret-stat-card">
          <div className="ret-stat-icon" style={{ background: 'var(--info-dim)', color: 'var(--info)' }}><TrendingUp size={18} /></div>
          <div className="ret-stat-body">
            <div className="ret-stat-label">Target Corpus (4% rule)</div>
            <div className="ret-stat-value">{fmt(targetCorpus)}</div>
            <div className="ret-stat-sub">{fmt(parseFloat(profile.desired_monthly_income))}/mo desired income</div>
          </div>
        </div>
        <div className="ret-stat-card">
          <div className="ret-stat-icon" style={{ background: 'var(--warning-dim)', color: 'var(--warning)' }}><Clock size={18} /></div>
          <div className="ret-stat-body">
            <div className="ret-stat-label">Portfolio Lasts</div>
            <div className="ret-stat-value">{sustainYears === '∞' ? 'Forever' : `${sustainYears} yrs`}</div>
            <div className="ret-stat-sub">
              {depletionAge === '∞' ? 'Indefinitely sustainable' : `Depletes at age ${depletionAge}`}
            </div>
          </div>
        </div>
        <div className="ret-stat-card">
          <div className="ret-stat-icon" style={{ background: 'var(--pink-dim)', color: 'var(--pink)' }}><ShieldCheck size={18} /></div>
          <div className="ret-stat-body">
            <div className="ret-stat-label">Monthly Contribution Needed</div>
            <div className="ret-stat-value">{onTrack ? fmt(parseFloat(profile.monthly_contribution)) : fmt(requiredMonthly)}</div>
            <div className="ret-stat-sub">
              {onTrack ? 'Current contributions sufficient' : `You contribute ${fmt(parseFloat(profile.monthly_contribution))}/mo`}
            </div>
          </div>
        </div>
      </div>

      {/* Progress toward target */}
      <Panel title="Progress Toward Target" tag={`${gapPct.toFixed(1)}% funded`}>
        <div className="ret-progress-wrap">
          <div className="ret-progress-bar">
            <div
              className="ret-progress-fill"
              style={{ width: `${gapPct}%`, background: onTrack ? 'var(--accent)' : 'var(--warning)' }}
            />
            <div className="ret-progress-target" />
          </div>
          <div className="ret-progress-labels">
            <span>{fmt(finalNominal)} projected</span>
            <span className="ret-progress-goal">{fmt(targetCorpus)} goal</span>
          </div>
        </div>
      </Panel>

      {/* Projection chart */}
      <Panel title="Portfolio Growth Projection" tag={`${yearsToRetirement}-year outlook`} style={{ marginTop: 16 }}>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={projectionData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id="nomG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="realG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.2} />
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} interval={Math.floor(yearsToRetirement / 6)} />
            <YAxis hide />
            <Tooltip content={customTooltip} />
            <ReferenceLine y={targetCorpus} stroke="#fbbf24" strokeDasharray="5 4" strokeWidth={1.5} label={{ value: 'Target', fill: '#fbbf24', fontSize: 11, position: 'insideTopRight' }} />
            <Area type="monotone" dataKey="nominal" stroke="#34d399" strokeWidth={2} fill="url(#nomG)" name="Nominal" />
            <Area type="monotone" dataKey="real" stroke="#6366f1" strokeWidth={1.5} fill="url(#realG)" name="Real" strokeDasharray="4 3" />
          </AreaChart>
        </ResponsiveContainer>
        <div className="ret-chart-legend">
          <span><i style={{ background: '#34d399' }} />Nominal value</span>
          <span><i style={{ background: '#6366f1', opacity: 0.7 }} />Real value (inflation-adjusted)</span>
          <span><i style={{ background: '#fbbf24' }} />Target corpus</span>
        </div>
      </Panel>

      {/* Two-column: milestones + assumptions */}
      <div className="ret-bottom-grid">
        {/* Milestones */}
        <Panel title="Savings Milestones">
          <div className="ret-milestones">
            {[100000, 250000, 500000, 1000000, 2000000].map(target => {
              const hit = projectionData.find(d => d.nominal >= target);
              const reached = !!hit;
              return (
                <div className="ret-milestone-row" key={target}>
                  <div className={`ret-milestone-dot ${reached ? 'reached' : ''}`} />
                  <div className="ret-milestone-info">
                    <div className="ret-milestone-amount">{fmt(target)}</div>
                    {reached
                      ? <div className="ret-milestone-when">Age {hit.age} &middot; {hit.year}</div>
                      : <div className="ret-milestone-when ret-milestone-pending">Not reached in projection</div>}
                  </div>
                  {reached && <div className="ret-milestone-badge">✓</div>}
                </div>
              );
            })}
          </div>
        </Panel>

        {/* Assumptions */}
        <Panel title="Your Assumptions">
          <div className="ret-assumptions">
            <div className="ret-assumption-row">
              <span className="ret-assumption-label">Current Age</span>
              <span className="ret-assumption-value">{profile.current_age}</span>
            </div>
            <div className="ret-assumption-row">
              <span className="ret-assumption-label">Retirement Age</span>
              <span className="ret-assumption-value">{profile.retirement_age}</span>
            </div>
            <div className="ret-assumption-row">
              <span className="ret-assumption-label">Current Savings</span>
              <span className="ret-assumption-value">{fmt(profile.current_savings)}</span>
            </div>
            <div className="ret-assumption-row">
              <span className="ret-assumption-label">Monthly Contribution</span>
              <span className="ret-assumption-value">{fmtFull(profile.monthly_contribution)}</span>
            </div>
            <div className="ret-assumption-row">
              <span className="ret-assumption-label">Expected Return</span>
              <span className="ret-assumption-value">{profile.expected_return}% / yr</span>
            </div>
            <div className="ret-assumption-row">
              <span className="ret-assumption-label">Inflation Rate</span>
              <span className="ret-assumption-value">{profile.inflation_rate}% / yr</span>
            </div>
            <div className="ret-assumption-row">
              <span className="ret-assumption-label">Desired Monthly Income</span>
              <span className="ret-assumption-value">{fmtFull(profile.desired_monthly_income)}</span>
            </div>
            <div className="ret-assumption-row">
              <span className="ret-assumption-label">Social Security Est.</span>
              <span className="ret-assumption-value">{fmtFull(profile.social_security_estimate)}/mo</span>
            </div>
          </div>
          <button className="btn btn-full" style={{ marginTop: 16 }} onClick={openEdit}>
            <Settings size={14} /> Update Assumptions
          </button>
        </Panel>
      </div>

      {/* Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Edit Retirement Profile">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Current Age</label>
              <input className="form-input" type="number" min="18" max="80" required
                value={form.current_age} onChange={e => setForm({ ...form, current_age: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Retirement Age</label>
              <input className="form-input" type="number" min="40" max="90" required
                value={form.retirement_age} onChange={e => setForm({ ...form, retirement_age: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Current Savings ($)</label>
              <input className="form-input" type="number" step="100" min="0" required
                value={form.current_savings} onChange={e => setForm({ ...form, current_savings: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Contribution ($)</label>
              <input className="form-input" type="number" step="50" min="0" required
                value={form.monthly_contribution} onChange={e => setForm({ ...form, monthly_contribution: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Expected Annual Return (%)</label>
              <input className="form-input" type="number" step="0.1" min="1" max="20" required
                value={form.expected_return} onChange={e => setForm({ ...form, expected_return: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Inflation Rate (%)</label>
              <input className="form-input" type="number" step="0.1" min="0" max="10" required
                value={form.inflation_rate} onChange={e => setForm({ ...form, inflation_rate: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Desired Monthly Income ($)</label>
              <input className="form-input" type="number" step="100" min="0" required
                value={form.desired_monthly_income} onChange={e => setForm({ ...form, desired_monthly_income: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Social Security Est. ($/mo)</label>
              <input className="form-input" type="number" step="50" min="0"
                value={form.social_security_estimate} onChange={e => setForm({ ...form, social_security_estimate: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-accent btn-full" style={{ marginTop: 8 }}>
            <Settings size={16} /> Save Profile
          </button>
        </form>
      </Modal>
    </div>
  );
}
