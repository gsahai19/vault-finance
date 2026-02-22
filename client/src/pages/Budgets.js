import React, { useState, useEffect } from 'react';
import Panel from '../components/Panel';
import { fetchBudgets } from '../api';

const fmtFull = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const now = new Date();
  const [month] = useState(now.getMonth() + 1);
  const [year] = useState(now.getFullYear());

  useEffect(() => {
    fetchBudgets(month, year).then(setBudgets).catch(console.error);
  }, [month, year]);

  const totalBudget = budgets.reduce((s, b) => s + parseFloat(b.amount), 0);
  const totalSpent = budgets.reduce((s, b) => s + parseFloat(b.spent), 0);
  const totalPct = totalBudget > 0 ? Math.round(totalSpent / totalBudget * 100) : 0;

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 600 }}>Monthly Budget</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
          {now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} · {fmtFull(totalSpent)} of {fmtFull(totalBudget)} spent ({totalPct}%)
        </p>
      </div>

      {/* Overall progress */}
      <Panel style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 14 }}>
          <span style={{ fontWeight: 600 }}>Overall Budget Usage</span>
          <span style={{ color: totalPct > 90 ? 'var(--danger)' : totalPct > 70 ? 'var(--warning)' : 'var(--accent)', fontWeight: 600 }}>{totalPct}%</span>
        </div>
        <div className="goal-track" style={{ marginTop: 0, height: 10 }}>
          <div className="goal-fill" style={{ width: Math.min(totalPct, 100) + '%', background: totalPct > 90 ? 'var(--danger)' : totalPct > 70 ? 'var(--warning)' : 'var(--accent)' }} />
        </div>
      </Panel>

      {/* Category budgets */}
      <div style={{ display: 'grid', gap: 12 }}>
        {budgets.map(b => {
          const spent = parseFloat(b.spent);
          const budget = parseFloat(b.amount);
          const pct = budget > 0 ? Math.round(spent / budget * 100) : 0;
          const color = pct > 100 ? 'var(--danger)' : pct > 80 ? 'var(--warning)' : b.category_color || 'var(--accent)';
          const remaining = budget - spent;

          return (
            <Panel key={b.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ fontSize: 22, width: 40, textAlign: 'center' }}>{b.category_icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>{b.category_name}</span>
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{fmtFull(spent)} / {fmtFull(budget)}</span>
                  </div>
                  <div className="goal-track" style={{ marginTop: 0 }}>
                    <div className="goal-fill" style={{ width: Math.min(pct, 100) + '%', background: color }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12 }}>
                    <span style={{ color }}>{pct}% used</span>
                    <span style={{ color: remaining >= 0 ? 'var(--text-muted)' : 'var(--danger)' }}>
                      {remaining >= 0 ? fmtFull(remaining) + ' left' : fmtFull(Math.abs(remaining)) + ' over'}
                    </span>
                  </div>
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
