import React, { useState, useEffect } from 'react';
import { Trash2, Filter } from 'lucide-react';
import Panel from '../components/Panel';
import { fetchTransactions, deleteTransaction } from '../api';

const fmtFull = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function Transactions() {
  const [txData, setTxData] = useState({ data: [], total: 0 });
  const [filter, setFilter] = useState({ type: '', limit: 25, offset: 0 });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { setTxData(await fetchTransactions(filter)); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    await deleteTransaction(id);
    load();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 600 }}>Transactions</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{txData.total} transactions</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="form-select" style={{ width: 'auto', padding: '8px 12px', fontSize: 13 }}
            value={filter.type} onChange={e => setFilter({ ...filter, type: e.target.value, offset: 0 })}>
            <option value="">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
      </div>

      <Panel>
        {loading ? <div className="loading-state" style={{ height: 200 }}>Loading...</div> : (
          <div className="tx-list">
            {txData.data.map(tx => (
              <div className="tx-row" key={tx.id} style={{ gap: 14 }}>
                <div className="tx-icon" style={{ background: tx.type === 'income' ? 'var(--accent-dim)' : 'var(--danger-dim)' }}>{tx.category_icon || '💳'}</div>
                <div className="tx-details" style={{ flex: 1 }}>
                  <div className="tx-name">{tx.description}</div>
                  <div className="tx-cat">{tx.category_name || 'Uncategorized'} · {tx.account_name}</div>
                </div>
                <div className="tx-right">
                  <div className={'tx-amount ' + tx.type}>{tx.type === 'income' ? '+' : '-'}{fmtFull(tx.amount)}</div>
                  <div className="tx-date">{new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                </div>
                <button className="btn btn-danger" style={{ padding: '6px 8px', border: 'none', background: 'transparent' }} onClick={() => handleDelete(tx.id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {txData.total > filter.limit && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20 }}>
            <button className="btn" disabled={filter.offset === 0} onClick={() => setFilter({ ...filter, offset: filter.offset - filter.limit })}>Previous</button>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', padding: '10px 0' }}>
              {filter.offset + 1}-{Math.min(filter.offset + filter.limit, txData.total)} of {txData.total}
            </span>
            <button className="btn" disabled={filter.offset + filter.limit >= txData.total} onClick={() => setFilter({ ...filter, offset: filter.offset + filter.limit })}>Next</button>
          </div>
        )}
      </Panel>
    </div>
  );
}
