import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, CreditCard, Landmark, PiggyBank, TrendingUp, Wallet, DollarSign } from 'lucide-react';
import Panel from '../components/Panel';
import Modal from '../components/Modal';
import { fetchAccounts, createAccount, updateAccount, deleteAccount } from '../api';
import './Accounts.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
const fmtFull = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

const TYPE_META = {
  checking:    { label: 'Checking',      Icon: Landmark,   color: '#34d399' },
  savings:     { label: 'Savings',       Icon: PiggyBank,  color: '#6366f1' },
  credit_card: { label: 'Credit Card',   Icon: CreditCard, color: '#f87171' },
  investment:  { label: 'Investment',    Icon: TrendingUp, color: '#fbbf24' },
  loan:        { label: 'Loan',          Icon: DollarSign, color: '#f472b6' },
  cash:        { label: 'Cash',          Icon: Wallet,     color: '#06b6d4' },
};

const EMPTY_FORM = {
  name: '', type: 'checking', institution: '',
  balance: '', color: '#34d399', currency: 'USD',
};

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    try {
      const data = await fetchAccounts();
      setAccounts(data);
    } catch (err) { console.error('Failed to load accounts:', err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (acct) => {
    setEditingId(acct.id);
    setForm({
      name: acct.name, type: acct.type,
      institution: acct.institution || '',
      balance: parseFloat(acct.balance).toString(),
      color: acct.color, currency: acct.currency,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form, balance: parseFloat(form.balance) || 0 };
    if (editingId) {
      await updateAccount(editingId, payload);
    } else {
      await createAccount(payload);
    }
    setShowModal(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this account? It will be hidden but not permanently deleted.')) return;
    await deleteAccount(id);
    load();
  };

  const f = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Summary calculations
  const totalAssets = accounts
    .filter(a => parseFloat(a.balance) > 0)
    .reduce((s, a) => s + parseFloat(a.balance), 0);
  const totalLiabilities = accounts
    .filter(a => parseFloat(a.balance) < 0)
    .reduce((s, a) => s + parseFloat(a.balance), 0);
  const netWorth = totalAssets + totalLiabilities;

  // Group accounts by type
  const grouped = Object.keys(TYPE_META).reduce((acc, type) => {
    const group = accounts.filter(a => a.type === type);
    if (group.length) acc[type] = group;
    return acc;
  }, {});

  if (loading) return <div className="loading-state">Loading accounts...</div>;

  return (
    <div>
      {/* Header */}
      <div className="acct-header">
        <div>
          <h1 className="acct-title">Accounts</h1>
          <p className="acct-sub">{accounts.length} active {accounts.length === 1 ? 'account' : 'accounts'}</p>
        </div>
        <button className="btn btn-accent" onClick={openAdd}><Plus size={16} /> Add Account</button>
      </div>

      {/* Summary stat strip */}
      <div className="acct-summary-strip">
        <div className="acct-summary-item">
          <div className="acct-summary-label">Total Assets</div>
          <div className="acct-summary-value" style={{ color: 'var(--accent)' }}>{fmt(totalAssets)}</div>
        </div>
        <div className="acct-summary-divider" />
        <div className="acct-summary-item">
          <div className="acct-summary-label">Total Liabilities</div>
          <div className="acct-summary-value" style={{ color: 'var(--danger)' }}>{fmt(totalLiabilities)}</div>
        </div>
        <div className="acct-summary-divider" />
        <div className="acct-summary-item">
          <div className="acct-summary-label">Net Worth</div>
          <div className="acct-summary-value" style={{ color: netWorth >= 0 ? 'var(--accent)' : 'var(--danger)' }}>{fmt(netWorth)}</div>
        </div>
        <div className="acct-summary-divider" />
        <div className="acct-summary-item">
          <div className="acct-summary-label">Accounts</div>
          <div className="acct-summary-value">{accounts.length}</div>
        </div>
      </div>

      {/* Account groups */}
      {Object.entries(grouped).map(([type, group]) => {
        const { label, Icon, color } = TYPE_META[type];
        const groupTotal = group.reduce((s, a) => s + parseFloat(a.balance), 0);
        return (
          <div key={type} className="acct-group">
            <div className="acct-group-header">
              <div className="acct-group-left">
                <div className="acct-group-icon" style={{ background: color + '22', color }}>
                  <Icon size={16} />
                </div>
                <span className="acct-group-label">{label}</span>
                <span className="acct-group-count">{group.length}</span>
              </div>
              <span className="acct-group-total" style={{ color: groupTotal < 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
                {fmtFull(groupTotal)}
              </span>
            </div>

            <div className="acct-cards">
              {group.map(acct => {
                const bal = parseFloat(acct.balance);
                const isNeg = bal < 0;
                return (
                  <div className="acct-card" key={acct.id} style={{ borderTopColor: acct.color }}>
                    <div className="acct-card-top">
                      <div className="acct-card-name">{acct.name}</div>
                      <div className="acct-card-actions">
                        <button className="acct-action-btn" onClick={() => openEdit(acct)} title="Edit">
                          <Pencil size={13} />
                        </button>
                        <button className="acct-action-btn acct-action-del" onClick={() => handleDelete(acct.id)} title="Deactivate">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    {acct.institution && (
                      <div className="acct-card-institution">{acct.institution}</div>
                    )}
                    <div className="acct-card-balance" style={{ color: isNeg ? 'var(--danger)' : 'var(--text-primary)' }}>
                      {fmtFull(bal)}
                    </div>
                    <div className="acct-card-footer">
                      <span className="acct-card-type-badge" style={{ background: acct.color + '22', color: acct.color }}>
                        {label}
                      </span>
                      <span className="acct-card-currency">{acct.currency}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {accounts.length === 0 && (
        <Panel>
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
            No accounts yet. Click "Add Account" to get started.
          </div>
        </Panel>
      )}

      {/* Add / Edit Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditingId(null); }} title={editingId ? 'Edit Account' : 'Add Account'}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Account Name</label>
              <input className="form-input" required placeholder="e.g. Main Checking" value={form.name} onChange={f('name')} />
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-select" value={form.type} onChange={f('type')}>
                {Object.entries(TYPE_META).map(([val, { label }]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Institution</label>
            <input className="form-input" placeholder="e.g. Chase Bank" value={form.institution} onChange={f('institution')} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Balance</label>
              <input className="form-input" type="number" step="0.01" required placeholder="0.00"
                value={form.balance} onChange={f('balance')} />
            </div>
            <div className="form-group">
              <label className="form-label">Currency</label>
              <select className="form-select" value={form.currency} onChange={f('currency')}>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="CAD">CAD</option>
                <option value="AUD">AUD</option>
                <option value="INR">INR</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Color</label>
            <div className="acct-color-row">
              {['#34d399','#6366f1','#fbbf24','#f472b6','#f87171','#06b6d4','#a855f7','#64748b'].map(c => (
                <button key={c} type="button" className={`acct-color-swatch ${form.color === c ? 'selected' : ''}`}
                  style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />
              ))}
              <input type="color" className="acct-color-custom" value={form.color}
                onChange={e => setForm({ ...form, color: e.target.value })} title="Custom color" />
            </div>
          </div>
          <button type="submit" className="btn btn-accent btn-full" style={{ marginTop: 8 }}>
            {editingId ? <><Pencil size={16} /> Update Account</> : <><Plus size={16} /> Add Account</>}
          </button>
        </form>
      </Modal>
    </div>
  );
}
