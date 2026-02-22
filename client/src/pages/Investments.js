import React, { useState, useEffect, useCallback } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Plus, ChevronUp, ChevronDown, Pencil, Trash2, ArrowUpDown } from 'lucide-react';
import StatCard from '../components/StatCard';
import Panel from '../components/Panel';
import Modal from '../components/Modal';
import { fetchInvestments, createInvestment, updateInvestment, deleteInvestment, fetchAccounts } from '../api';
import './Investments.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
const fmtFull = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const fmtPct = (n) => (n >= 0 ? '+' : '') + parseFloat(n).toFixed(2) + '%';

const ASSET_COLORS = {
  stock: '#6366f1', etf: '#34d399', bond: '#fbbf24', crypto: '#f472b6',
  mutual_fund: '#06b6d4', reit: '#a855f7', other: '#64748b',
};
const ASSET_LABELS = {
  stock: 'Stock', etf: 'ETF', bond: 'Bond', crypto: 'Crypto',
  mutual_fund: 'Mutual Fund', reit: 'REIT', other: 'Other',
};
const PIE_COLORS = ['#34d399','#6366f1','#fbbf24','#f472b6','#f87171','#06b6d4','#a855f7','#64748b'];

const emptyForm = { ticker: '', name: '', shares: '', avg_cost: '', current_price: '', asset_type: 'stock', account_id: '' };

export default function Investments() {
  const [investments, setInvestments] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [sortField, setSortField] = useState('market_value');
  const [sortDir, setSortDir] = useState('desc');
  const [filterType, setFilterType] = useState('all');

  const load = useCallback(async () => {
    try {
      const data = await fetchInvestments();
      setInvestments(data);
    } catch (err) { console.error('Failed to load investments:', err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = async () => {
    try { setAccounts(await fetchAccounts()); } catch (e) { /* continue without accounts */ }
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = async (inv) => {
    try { setAccounts(await fetchAccounts()); } catch (e) { /* continue */ }
    setEditingId(inv.id);
    setForm({
      ticker: inv.ticker, name: inv.name, shares: parseFloat(inv.shares).toString(),
      avg_cost: parseFloat(inv.avg_cost).toString(), current_price: parseFloat(inv.current_price).toString(),
      asset_type: inv.asset_type, account_id: inv.account_id || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      shares: parseFloat(form.shares),
      avg_cost: parseFloat(form.avg_cost),
      current_price: parseFloat(form.current_price || form.avg_cost),
      account_id: form.account_id || null,
    };
    if (editingId) {
      await updateInvestment(editingId, payload);
    } else {
      await createInvestment(payload);
    }
    setShowModal(false);
    setForm(emptyForm);
    setEditingId(null);
    load();
  };

  const handleDelete = async (id) => {
    await deleteInvestment(id);
    load();
  };

  const handleSort = (field) => {
    if (sortField === field) { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }
    else { setSortField(field); setSortDir('desc'); }
  };

  // Filtered & sorted investments
  const filtered = investments.filter(inv => filterType === 'all' || inv.asset_type === filterType);
  const sorted = [...filtered].sort((a, b) => {
    let aVal, bVal;
    if (sortField === 'market_value' || sortField === 'total_gain') {
      aVal = parseFloat(a[sortField]); bVal = parseFloat(b[sortField]);
    } else if (sortField === 'gain_pct') {
      aVal = parseFloat(a.gain_pct); bVal = parseFloat(b.gain_pct);
    } else if (sortField === 'ticker') {
      aVal = a.ticker; bVal = b.ticker;
      return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    } else {
      aVal = parseFloat(a[sortField]); bVal = parseFloat(b[sortField]);
    }
    return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
  });

  // Portfolio stats
  const totalValue = investments.reduce((s, inv) => s + parseFloat(inv.market_value), 0);
  const totalCost = investments.reduce((s, inv) => s + parseFloat(inv.shares) * parseFloat(inv.avg_cost), 0);
  const totalGain = totalValue - totalCost;
  const totalGainPct = totalCost > 0 ? ((totalValue - totalCost) / totalCost * 100) : 0;

  const bestPerformer = investments.length ? investments.reduce((best, inv) => parseFloat(inv.gain_pct) > parseFloat(best.gain_pct) ? inv : best) : null;
  const worstPerformer = investments.length ? investments.reduce((worst, inv) => parseFloat(inv.gain_pct) < parseFloat(worst.gain_pct) ? inv : worst) : null;

  // Asset allocation data
  const allocationMap = {};
  investments.forEach(inv => {
    const type = inv.asset_type || 'other';
    if (!allocationMap[type]) allocationMap[type] = 0;
    allocationMap[type] += parseFloat(inv.market_value);
  });
  const allocationData = Object.entries(allocationMap).map(([type, value]) => ({
    name: ASSET_LABELS[type] || type,
    value,
    type,
    pct: totalValue > 0 ? (value / totalValue * 100).toFixed(1) : 0,
  })).sort((a, b) => b.value - a.value);

  // Unique asset types in portfolio for filter
  const assetTypes = [...new Set(investments.map(inv => inv.asset_type || 'other'))];

  if (loading) return <div className="loading-state">Loading portfolio...</div>;

  return (
    <div>
      <div className="inv-page-header">
        <div>
          <h1 className="inv-page-title">Investment Portfolio</h1>
          <p className="inv-page-sub">{investments.length} holdings across {assetTypes.length} asset {assetTypes.length === 1 ? 'type' : 'types'}</p>
        </div>
        <button className="btn btn-accent" onClick={openAdd}><Plus size={16} /> Add Investment</button>
      </div>

      {/* Summary Stats */}
      <div className="inv-stats-grid">
        <StatCard label="Portfolio Value" value={fmt(totalValue)} color="var(--accent)" delay={50} />
        <StatCard label="Total Gain / Loss" value={(totalGain >= 0 ? '+' : '') + fmt(totalGain)} changeLabel={fmtPct(totalGainPct)} isPositive={totalGain >= 0} color={totalGain >= 0 ? 'var(--accent)' : 'var(--danger)'} delay={100} />
        <StatCard label="Best Performer" value={bestPerformer ? bestPerformer.ticker : '—'} changeLabel={bestPerformer ? fmtPct(bestPerformer.gain_pct) : ''} isPositive={bestPerformer ? parseFloat(bestPerformer.gain_pct) >= 0 : true} color="var(--info)" delay={150} />
        <StatCard label="Worst Performer" value={worstPerformer ? worstPerformer.ticker : '—'} changeLabel={worstPerformer ? fmtPct(worstPerformer.gain_pct) : ''} isPositive={worstPerformer ? parseFloat(worstPerformer.gain_pct) >= 0 : false} color="var(--warning)" delay={200} />
      </div>

      <div className="inv-page-grid">
        {/* Asset Allocation Chart */}
        <Panel title="Asset Allocation" tag={assetTypes.length + ' types'}>
          {allocationData.length > 0 ? (
            <div className="alloc-layout">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={allocationData} dataKey="value" cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={2}>
                    {allocationData.map((entry, i) => <Cell key={entry.type} fill={ASSET_COLORS[entry.type] || PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a2035', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 13 }} formatter={v => fmtFull(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="alloc-legend">
                {allocationData.map((entry, i) => (
                  <div className="alloc-item" key={entry.type}>
                    <div className="alloc-item-left">
                      <i style={{ background: ASSET_COLORS[entry.type] || PIE_COLORS[i % PIE_COLORS.length] }} />
                      {entry.name}
                    </div>
                    <div className="alloc-item-right">
                      <span className="alloc-value">{fmt(entry.value)}</span>
                      <span className="alloc-pct">{entry.pct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 40 }}>No investments yet</p>
          )}
        </Panel>

        {/* Top Holdings by Value */}
        <Panel title="Top Holdings" tag="By market value">
          <div className="top-holdings">
            {investments.slice(0, 5).map((inv, i) => {
              const pct = totalValue > 0 ? (parseFloat(inv.market_value) / totalValue * 100).toFixed(1) : 0;
              return (
                <div className="top-holding-row" key={inv.id}>
                  <div className="top-holding-rank">#{i + 1}</div>
                  <div className="top-holding-ticker" style={{ background: ASSET_COLORS[inv.asset_type] + '22', color: ASSET_COLORS[inv.asset_type] }}>{inv.ticker}</div>
                  <div className="top-holding-info">
                    <div className="top-holding-name">{inv.name}</div>
                    <div className="top-holding-meta">{ASSET_LABELS[inv.asset_type] || inv.asset_type} &middot; {pct}% of portfolio</div>
                  </div>
                  <div className="top-holding-value">{fmt(inv.market_value)}</div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      {/* Holdings Table */}
      <Panel title="All Holdings" tag={filtered.length + ' positions'} style={{ marginTop: 16 }}>
        {/* Filter bar */}
        <div className="inv-filter-bar">
          <div className="inv-filters">
            <button className={`inv-filter-btn ${filterType === 'all' ? 'active' : ''}`} onClick={() => setFilterType('all')}>All</button>
            {assetTypes.map(type => (
              <button key={type} className={`inv-filter-btn ${filterType === type ? 'active' : ''}`} onClick={() => setFilterType(type)}>
                {ASSET_LABELS[type] || type}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="inv-table-wrap">
          <table className="inv-table">
            <thead>
              <tr>
                <th className="inv-th sortable" onClick={() => handleSort('ticker')}>
                  Ticker {sortField === 'ticker' && <ArrowUpDown size={12} />}
                </th>
                <th className="inv-th">Name</th>
                <th className="inv-th">Type</th>
                <th className="inv-th inv-th-right sortable" onClick={() => handleSort('shares')}>
                  Shares {sortField === 'shares' && <ArrowUpDown size={12} />}
                </th>
                <th className="inv-th inv-th-right">Avg Cost</th>
                <th className="inv-th inv-th-right">Price</th>
                <th className="inv-th inv-th-right sortable" onClick={() => handleSort('market_value')}>
                  Value {sortField === 'market_value' && <ArrowUpDown size={12} />}
                </th>
                <th className="inv-th inv-th-right sortable" onClick={() => handleSort('gain_pct')}>
                  Gain/Loss {sortField === 'gain_pct' && <ArrowUpDown size={12} />}
                </th>
                <th className="inv-th inv-th-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(inv => {
                const gain = parseFloat(inv.total_gain);
                const gainPct = parseFloat(inv.gain_pct);
                const isUp = gainPct >= 0;
                return (
                  <tr className="inv-tr" key={inv.id}>
                    <td className="inv-td">
                      <span className="inv-table-ticker">{inv.ticker}</span>
                    </td>
                    <td className="inv-td inv-td-name">{inv.name}</td>
                    <td className="inv-td">
                      <span className="inv-type-badge" style={{ background: (ASSET_COLORS[inv.asset_type] || '#64748b') + '22', color: ASSET_COLORS[inv.asset_type] || '#64748b' }}>
                        {ASSET_LABELS[inv.asset_type] || inv.asset_type}
                      </span>
                    </td>
                    <td className="inv-td inv-td-right">{parseFloat(inv.shares).toLocaleString()}</td>
                    <td className="inv-td inv-td-right">{fmtFull(inv.avg_cost)}</td>
                    <td className="inv-td inv-td-right">{fmtFull(inv.current_price)}</td>
                    <td className="inv-td inv-td-right inv-td-bold">{fmtFull(inv.market_value)}</td>
                    <td className="inv-td inv-td-right">
                      <div className={`inv-gain ${isUp ? 'up' : 'down'}`}>
                        {isUp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        <span>{fmtFull(Math.abs(gain))}</span>
                      </div>
                      <div className={`inv-gain-pct ${isUp ? 'up' : 'down'}`}>{fmtPct(gainPct)}</div>
                    </td>
                    <td className="inv-td inv-td-center">
                      <div className="inv-actions">
                        <button className="inv-action-btn" onClick={() => openEdit(inv)} title="Edit"><Pencil size={14} /></button>
                        <button className="inv-action-btn inv-action-del" onClick={() => handleDelete(inv.id)} title="Delete"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {sorted.length === 0 && (
            <div className="inv-empty">
              {filterType === 'all' ? 'No investments yet. Click "Add Investment" to get started.' : `No ${ASSET_LABELS[filterType] || filterType} investments.`}
            </div>
          )}
        </div>
      </Panel>

      {/* Add / Edit Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditingId(null); }} title={editingId ? 'Edit Investment' : 'Add Investment'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Ticker Symbol</label>
              <input className="form-input" required placeholder="e.g. AAPL" value={form.ticker} onChange={e => setForm({ ...form, ticker: e.target.value.toUpperCase() })} />
            </div>
            <div className="form-group">
              <label className="form-label">Asset Type</label>
              <select className="form-select" value={form.asset_type} onChange={e => setForm({ ...form, asset_type: e.target.value })}>
                {Object.entries(ASSET_LABELS).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input className="form-input" required placeholder="e.g. Apple Inc." value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Shares</label>
              <input className="form-input" type="number" step="0.0001" required placeholder="0" value={form.shares} onChange={e => setForm({ ...form, shares: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Avg Cost per Share</label>
              <input className="form-input" type="number" step="0.01" required placeholder="0.00" value={form.avg_cost} onChange={e => setForm({ ...form, avg_cost: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Current Price</label>
              <input className="form-input" type="number" step="0.01" placeholder="0.00 (defaults to avg cost)" value={form.current_price} onChange={e => setForm({ ...form, current_price: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Account</label>
              <select className="form-select" value={form.account_id} onChange={e => setForm({ ...form, account_id: e.target.value })}>
                <option value="">None</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-accent btn-full" style={{ marginTop: 8 }}>
            {editingId ? <><Pencil size={16} /> Update Investment</> : <><Plus size={16} /> Add Investment</>}
          </button>
        </form>
      </Modal>
    </div>
  );
}
