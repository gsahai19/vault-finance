import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import Panel from '../components/Panel';
import Modal from '../components/Modal';
import { fetchGoals, createGoal, updateGoal } from '../api';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', icon: '🎯', target_amount: '', current_amount: '0', target_date: '', color: '#34d399' });

  const load = async () => { try { setGoals(await fetchGoals()); } catch (e) { console.error(e); } };
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await createGoal({ ...form, target_amount: parseFloat(form.target_amount), current_amount: parseFloat(form.current_amount || 0) });
    setShowAdd(false);
    setForm({ name: '', icon: '🎯', target_amount: '', current_amount: '0', target_date: '', color: '#34d399' });
    load();
  };

  const addFunds = async (goal, amount) => {
    const newAmt = parseFloat(goal.current_amount) + amount;
    await updateGoal(goal.id, { current_amount: newAmt });
    load();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 600 }}>Financial Goals</h1>
        <button className="btn btn-accent" onClick={() => setShowAdd(true)}><Plus size={16} /> New Goal</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 16 }}>
        {goals.map(g => {
          const pct = Math.round(parseFloat(g.current_amount) / parseFloat(g.target_amount) * 100);
          return (
            <Panel key={g.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: g.color + '22', color: g.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>{g.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 600 }}>{g.name}</div>
                  {g.target_date && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Target: {new Date(g.target_date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>}
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-display)', color: g.color }}>{pct}%</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
                <span>{fmt(g.current_amount)} saved</span>
                <span>{fmt(g.target_amount)} goal</span>
              </div>
              <div className="goal-track" style={{ marginTop: 0 }}>
                <div className="goal-fill" style={{ width: pct + '%', background: g.color }} />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                {[50, 100, 500].map(amt => (
                  <button key={amt} className="btn" style={{ flex: 1, justifyContent: 'center', fontSize: 12 }}
                    onClick={() => addFunds(g, amt)}>+${amt}</button>
                ))}
              </div>
            </Panel>
          );
        })}
      </div>

      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Create New Goal">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Goal Name</label>
              <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Down Payment" />
            </div>
            <div className="form-group">
              <label className="form-label">Icon</label>
              <input className="form-input" value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Target Amount</label>
              <input className="form-input" type="number" step="0.01" required value={form.target_amount} onChange={e => setForm({ ...form, target_amount: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Current Amount</label>
              <input className="form-input" type="number" step="0.01" value={form.current_amount} onChange={e => setForm({ ...form, current_amount: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Target Date</label>
              <input className="form-input" type="date" value={form.target_date} onChange={e => setForm({ ...form, target_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Color</label>
              <input className="form-input" type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} style={{ height: 42, padding: 4 }} />
            </div>
          </div>
          <button type="submit" className="btn btn-accent btn-full" style={{ marginTop: 8 }}><Plus size={16} /> Create Goal</button>
        </form>
      </Modal>
    </div>
  );
}
