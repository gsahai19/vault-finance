import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Pencil, Trash2, Building2, Home, MapPin, TrendingUp, DollarSign
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Cell, PieChart, Pie
} from 'recharts';
import Panel from '../components/Panel';
import Modal from '../components/Modal';
import { fetchProperties, createProperty, updateProperty, deleteProperty, fetchAccounts } from '../api';
import './Properties.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n ?? 0);
const fmtFull = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n ?? 0);
const fmtPct = (n) => `${parseFloat(n ?? 0).toFixed(2)}%`;

const TYPE_META = {
  single_family: { label: 'Single Family', Icon: Home },
  condo:         { label: 'Condo',         Icon: Building2 },
  multi_family:  { label: 'Multi-Family',  Icon: Building2 },
  commercial:    { label: 'Commercial',    Icon: Building2 },
  land:          { label: 'Land',          Icon: MapPin },
  other:         { label: 'Other',         Icon: Building2 },
};

const PALETTE = ['#6366f1','#34d399','#fbbf24','#f87171','#06b6d4','#a855f7','#f59e0b','#64748b'];

const EMPTY_FORM = {
  name: '', address: '', property_type: 'single_family',
  purchase_price: '', current_value: '', purchase_date: '',
  mortgage_account_id: '', monthly_rent: '', monthly_expenses: '',
  color: '#6366f1', notes: '',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="prop-tooltip">
      <div className="prop-tooltip-label">{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: {fmt(p.value)}
        </div>
      ))}
    </div>
  );
};

export default function Properties() {
  const [properties, setProperties] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    try {
      const [props, accts] = await Promise.all([fetchProperties(), fetchAccounts()]);
      setProperties(props);
      setAccounts(accts.filter(a => a.type === 'loan'));
    } catch (err) { console.error('Failed to load properties:', err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (prop) => {
    setEditingId(prop.id);
    setForm({
      name: prop.name,
      address: prop.address || '',
      property_type: prop.property_type,
      purchase_price: prop.purchase_price,
      current_value: prop.current_value,
      purchase_date: prop.purchase_date ? prop.purchase_date.split('T')[0] : '',
      mortgage_account_id: prop.mortgage_account_id || '',
      monthly_rent: prop.monthly_rent,
      monthly_expenses: prop.monthly_expenses,
      color: prop.color,
      notes: prop.notes || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      purchase_price: parseFloat(form.purchase_price) || 0,
      current_value: parseFloat(form.current_value) || 0,
      monthly_rent: parseFloat(form.monthly_rent) || 0,
      monthly_expenses: parseFloat(form.monthly_expenses) || 0,
      mortgage_account_id: form.mortgage_account_id || null,
      purchase_date: form.purchase_date || null,
    };
    if (editingId) {
      await updateProperty(editingId, payload);
    } else {
      await createProperty(payload);
    }
    setShowModal(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this property? It will be hidden but not permanently deleted.')) return;
    await deleteProperty(id);
    load();
  };

  const f = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Summary stats
  const totalValue     = properties.reduce((s, p) => s + parseFloat(p.current_value), 0);
  const totalEquity    = properties.reduce((s, p) => s + parseFloat(p.equity ?? 0), 0);
  const annualRent     = properties.reduce((s, p) => s + parseFloat(p.annual_rent ?? 0), 0);
  const annualNOI      = properties.reduce((s, p) => s + parseFloat(p.annual_noi ?? 0), 0);

  // Chart data
  const incomeExpenseData = properties
    .filter(p => parseFloat(p.monthly_rent) > 0 || parseFloat(p.monthly_expenses) > 0)
    .map(p => ({
      name: p.name.length > 14 ? p.name.slice(0, 13) + '…' : p.name,
      'Monthly Rent': parseFloat(p.monthly_rent),
      'Monthly Expenses': parseFloat(p.monthly_expenses),
    }));

  const breakdownData = properties.map((p, i) => ({
    name: p.name,
    value: parseFloat(p.current_value),
    color: p.color || PALETTE[i % PALETTE.length],
  }));

  if (loading) return <div className="loading-state">Loading properties...</div>;

  return (
    <div>
      {/* Header */}
      <div className="prop-header">
        <div>
          <h1 className="prop-title">Properties</h1>
          <p className="prop-sub">{properties.length} {properties.length === 1 ? 'property' : 'properties'} in portfolio</p>
        </div>
        <button className="btn btn-accent" onClick={openAdd}><Plus size={16} /> Add Property</button>
      </div>

      {/* Stat strip */}
      <div className="prop-stat-strip">
        <div className="prop-stat">
          <div className="prop-stat-label">Portfolio Value</div>
          <div className="prop-stat-value" style={{ color: 'var(--accent)' }}>{fmt(totalValue)}</div>
        </div>
        <div className="prop-stat-divider" />
        <div className="prop-stat">
          <div className="prop-stat-label">Total Equity</div>
          <div className="prop-stat-value" style={{ color: totalEquity >= 0 ? 'var(--accent)' : 'var(--danger)' }}>{fmt(totalEquity)}</div>
        </div>
        <div className="prop-stat-divider" />
        <div className="prop-stat">
          <div className="prop-stat-label">Annual Rental Income</div>
          <div className="prop-stat-value">{fmt(annualRent)}</div>
        </div>
        <div className="prop-stat-divider" />
        <div className="prop-stat">
          <div className="prop-stat-label">Annual NOI</div>
          <div className="prop-stat-value" style={{ color: annualNOI >= 0 ? 'var(--accent)' : 'var(--danger)' }}>{fmt(annualNOI)}</div>
        </div>
      </div>

      {/* Charts row */}
      {properties.length > 0 && (
        <div className="prop-charts-row">
          {incomeExpenseData.length > 0 && (
            <Panel title="Income vs Expenses" className="prop-chart-panel">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={incomeExpenseData} barCategoryGap="30%">
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={v => `$${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Monthly Rent" fill="#34d399" radius={[4,4,0,0]} />
                  <Bar dataKey="Monthly Expenses" fill="#f87171" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </Panel>
          )}

          <Panel title="Portfolio Breakdown" className="prop-chart-panel">
            {breakdownData.length > 0 ? (
              <div className="prop-breakdown">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={breakdownData} dataKey="value" cx="50%" cy="50%"
                      innerRadius={55} outerRadius={80} paddingAngle={3}>
                      {breakdownData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => fmt(v)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="prop-breakdown-legend">
                  {breakdownData.map((d, i) => (
                    <div key={i} className="prop-legend-item">
                      <span className="prop-legend-dot" style={{ background: d.color }} />
                      <span className="prop-legend-name">{d.name}</span>
                      <span className="prop-legend-val">{fmt(d.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', paddingTop: 60 }}>No data</div>
            )}
          </Panel>
        </div>
      )}

      {/* Property cards */}
      {properties.length > 0 ? (
        <div className="prop-cards">
          {properties.map(prop => {
            const { label, Icon } = TYPE_META[prop.property_type] || TYPE_META.other;
            const appreciation = parseFloat(prop.appreciation ?? 0);
            const appreciationPct = parseFloat(prop.appreciation_pct ?? 0);
            const equity = parseFloat(prop.equity ?? 0);
            const capRate = parseFloat(prop.cap_rate ?? 0);
            const hasRent = parseFloat(prop.monthly_rent) > 0;

            return (
              <div className="prop-card" key={prop.id} style={{ borderTopColor: prop.color }}>
                <div className="prop-card-header">
                  <div className="prop-card-icon" style={{ background: prop.color + '22', color: prop.color }}>
                    <Icon size={18} />
                  </div>
                  <div className="prop-card-title-area">
                    <div className="prop-card-name">{prop.name}</div>
                    {prop.address && <div className="prop-card-address">{prop.address}</div>}
                  </div>
                  <div className="prop-card-actions">
                    <button className="prop-action-btn" onClick={() => openEdit(prop)} title="Edit">
                      <Pencil size={13} />
                    </button>
                    <button className="prop-action-btn prop-action-del" onClick={() => handleDelete(prop.id)} title="Remove">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="prop-card-value">{fmtFull(parseFloat(prop.current_value))}</div>

                <div className="prop-card-metrics">
                  <div className="prop-metric">
                    <div className="prop-metric-label">Equity</div>
                    <div className="prop-metric-value" style={{ color: equity >= 0 ? 'var(--accent)' : 'var(--danger)' }}>
                      {fmt(equity)}
                    </div>
                  </div>
                  <div className="prop-metric">
                    <div className="prop-metric-label">Appreciation</div>
                    <div className="prop-metric-value" style={{ color: appreciation >= 0 ? 'var(--accent)' : 'var(--danger)' }}>
                      <TrendingUp size={12} style={{ marginRight: 3 }} />
                      {fmtPct(appreciationPct)}
                    </div>
                  </div>
                  {parseFloat(prop.mortgage_balance) < 0 && (
                    <div className="prop-metric">
                      <div className="prop-metric-label">Mortgage</div>
                      <div className="prop-metric-value" style={{ color: 'var(--danger)' }}>
                        {fmt(Math.abs(parseFloat(prop.mortgage_balance)))}
                      </div>
                    </div>
                  )}
                  {hasRent && (
                    <>
                      <div className="prop-metric">
                        <div className="prop-metric-label">Monthly Rent</div>
                        <div className="prop-metric-value">
                          <DollarSign size={12} style={{ marginRight: 2 }} />
                          {fmtFull(parseFloat(prop.monthly_rent))}
                        </div>
                      </div>
                      <div className="prop-metric">
                        <div className="prop-metric-label">Cap Rate</div>
                        <div className="prop-metric-value" style={{ color: capRate >= 5 ? 'var(--accent)' : 'var(--text-primary)' }}>
                          {fmtPct(capRate)}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="prop-card-footer">
                  <span className="prop-type-badge" style={{ background: prop.color + '22', color: prop.color }}>
                    {label}
                  </span>
                  {prop.purchase_date && (
                    <span className="prop-purchase-date">
                      Since {new Date(prop.purchase_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Panel>
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
            No properties yet. Click "Add Property" to get started.
          </div>
        </Panel>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditingId(null); }}
        title={editingId ? 'Edit Property' : 'Add Property'}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Property Name</label>
              <input className="form-input" required placeholder="e.g. Primary Residence" value={form.name} onChange={f('name')} />
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-select" value={form.property_type} onChange={f('property_type')}>
                {Object.entries(TYPE_META).map(([val, { label }]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Address</label>
            <input className="form-input" placeholder="e.g. 123 Main St, Austin, TX" value={form.address} onChange={f('address')} />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Purchase Price</label>
              <input className="form-input" type="number" step="0.01" required placeholder="0.00" value={form.purchase_price} onChange={f('purchase_price')} />
            </div>
            <div className="form-group">
              <label className="form-label">Current Value</label>
              <input className="form-input" type="number" step="0.01" required placeholder="0.00" value={form.current_value} onChange={f('current_value')} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Purchase Date</label>
              <input className="form-input" type="date" value={form.purchase_date} onChange={f('purchase_date')} />
            </div>
            <div className="form-group">
              <label className="form-label">Linked Mortgage</label>
              <select className="form-select" value={form.mortgage_account_id} onChange={f('mortgage_account_id')}>
                <option value="">None</option>
                {accounts.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Monthly Rent</label>
              <input className="form-input" type="number" step="0.01" placeholder="0.00" value={form.monthly_rent} onChange={f('monthly_rent')} />
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Expenses</label>
              <input className="form-input" type="number" step="0.01" placeholder="0.00" value={form.monthly_expenses} onChange={f('monthly_expenses')} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Color</label>
            <div className="prop-color-row">
              {PALETTE.map(c => (
                <button key={c} type="button"
                  className={`prop-color-swatch ${form.color === c ? 'selected' : ''}`}
                  style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />
              ))}
              <input type="color" className="prop-color-custom" value={form.color}
                onChange={e => setForm({ ...form, color: e.target.value })} title="Custom color" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-input" rows={2} placeholder="Optional notes…" value={form.notes} onChange={f('notes')} style={{ resize: 'vertical' }} />
          </div>

          <button type="submit" className="btn btn-accent btn-full" style={{ marginTop: 8 }}>
            {editingId ? <><Pencil size={16} /> Update Property</> : <><Plus size={16} /> Add Property</>}
          </button>
        </form>
      </Modal>
    </div>
  );
}
