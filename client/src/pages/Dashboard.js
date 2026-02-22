import React, { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, CartesianGrid } from 'recharts';
import { Search, Bell, Plus, ChevronUp, ChevronDown } from 'lucide-react';
import StatCard from '../components/StatCard';
import Panel from '../components/Panel';
import Modal from '../components/Modal';
import { fetchDashboard, createTransaction, fetchCategories, fetchAccounts } from '../api';
import './Dashboard.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
const fmtFull = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const PIE_COLORS = ['#34d399','#6366f1','#fbbf24','#f472b6','#f87171','#64748b','#06b6d4','#a855f7'];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddTx, setShowAddTx] = useState(false);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [txForm, setTxForm] = useState({ type:'expense', amount:'', description:'', category_id:'', account_id:'', date: new Date().toISOString().split('T')[0] });

  const loadData = useCallback(async () => {
    try { setData(await fetchDashboard()); }
    catch (err) { console.error('Failed:', err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const openAddTx = async () => {
    const [cats, accts] = await Promise.all([fetchCategories(), fetchAccounts()]);
    setCategories(cats); setAccounts(accts); setShowAddTx(true);
  };

  const handleAddTx = async (e) => {
    e.preventDefault();
    await createTransaction({ ...txForm, amount: parseFloat(txForm.amount) });
    setShowAddTx(false);
    setTxForm({ type:'expense', amount:'', description:'', category_id:'', account_id:'', date: new Date().toISOString().split('T')[0] });
    loadData();
  };

  if (loading) return <div className="loading-state">Loading your finances...</div>;
  if (!data) return <div className="loading-state">Unable to connect. Ensure API runs on port 5000.</div>;

  const { summary, recent_transactions, goals, upcoming_bills, investments, monthly_summary, spending_by_category } = data;

  const nwRows = [
    { label: 'Financial Assets',  value: summary.financial_assets,      color: 'var(--accent)',  sign: '+' },
    { label: 'Real Estate',       value: summary.total_property_value,  color: '#6366f1',        sign: '+' },
    { label: 'Total Liabilities', value: summary.total_liabilities,     color: 'var(--danger)',  sign: '−' },
  ];

  const greetTime = new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening';

  return (
    <div>
      <div className="dash-header">
        <div>
          <p className="dash-greeting">{new Date().toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})} &middot; Good {greetTime}</p>
          <h1 className="dash-title">Financial Overview</h1>
        </div>
        <div className="dash-actions">
          <button className="btn"><Search size={16}/>Search</button>
          <button className="btn"><Bell size={16}/>Alerts</button>
          <button className="btn btn-accent" onClick={openAddTx}><Plus size={16}/>Add Transaction</button>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Net Worth" value={fmt(summary.net_worth)} changeLabel="+4.2% this month" isPositive color="var(--accent)" delay={50}/>
        <StatCard label="Monthly Income" value={fmt(summary.monthly_income)} changeLabel="+1.8% vs last" isPositive color="var(--info)" delay={100}/>
        <StatCard label="Monthly Spending" value={fmt(summary.monthly_expenses)} changeLabel="6.1% vs last month" isPositive={false} color="var(--warning)" delay={150}/>
        <StatCard label="Total Debt" value={fmt(summary.total_liabilities)} changeLabel="-$1,240 paid down" isPositive={false} changeColor="var(--accent)" color="var(--danger)" delay={200}/>
      </div>

      {/* Net Worth Breakdown */}
      <div className="nw-breakdown">
        <div className="nw-breakdown-title">Net Worth Breakdown</div>
        <div className="nw-breakdown-rows">
          {nwRows.map(row => {
            const barPct = summary.total_assets > 0 ? Math.min(100, row.value / summary.total_assets * 100) : 0;
            return (
              <div className="nw-row" key={row.label}>
                <div className="nw-row-left">
                  <span className="nw-row-sign" style={{ color: row.color }}>{row.sign}</span>
                  <span className="nw-row-label">{row.label}</span>
                </div>
                <div className="nw-row-bar-wrap">
                  <div className="nw-row-bar" style={{ width: barPct + '%', background: row.color }} />
                </div>
                <div className="nw-row-value" style={{ color: row.color }}>{fmt(row.value)}</div>
              </div>
            );
          })}
          <div className="nw-row nw-row-total">
            <div className="nw-row-left">
              <span className="nw-row-sign">=</span>
              <span className="nw-row-label">Net Worth</span>
            </div>
            <div className="nw-row-bar-wrap" />
            <div className="nw-row-value" style={{ color: summary.net_worth >= 0 ? 'var(--accent)' : 'var(--danger)' }}>
              {fmt(summary.net_worth)}
            </div>
          </div>
        </div>
      </div>

      <div className="dash-grid">
        {/* Income vs Expenses */}
        <Panel title="Income vs Expenses" tag="Last 8 months">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthly_summary} barGap={2}>
              <XAxis dataKey="month_label" axisLine={false} tickLine={false} tick={{fill:'#64748b',fontSize:12}}/>
              <YAxis hide/>
              <Tooltip contentStyle={{background:'#1a2035',border:'1px solid rgba(255,255,255,0.1)',borderRadius:10,fontSize:13}} formatter={v=>fmtFull(v)}/>
              <Bar dataKey="income" fill="#34d399" radius={[4,4,0,0]} maxBarSize={18}/>
              <Bar dataKey="expenses" fill="#6366f1" radius={[4,4,0,0]} maxBarSize={18}/>
            </BarChart>
          </ResponsiveContainer>
          <div className="chart-legend"><span><i style={{background:'var(--accent)'}}/>Income</span><span><i style={{background:'var(--info)'}}/>Expenses</span></div>
        </Panel>

        {/* Budget Breakdown */}
        <Panel title="Budget Breakdown" tag={new Date().toLocaleDateString('en-US',{month:'long',year:'numeric'})}>
          <div className="donut-layout">
            <ResponsiveContainer width={150} height={150}>
              <PieChart><Pie data={spending_by_category} dataKey="total" cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={2}>
                {spending_by_category.map((_,i)=><Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]}/>)}
              </Pie></PieChart>
            </ResponsiveContainer>
            <div className="donut-items">
              {spending_by_category.map((cat,i)=>(
                <div className="donut-item" key={cat.name}>
                  <div className="donut-item-left"><i style={{background:PIE_COLORS[i%PIE_COLORS.length]}}/>{cat.icon} {cat.name}</div>
                  <span className="donut-pct">{cat.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        {/* Goals */}
        <Panel title="Financial Goals" tag={goals.length+' active'}>
          <div className="goals-list">{goals.map(g=>{
            const pct=Math.round(parseFloat(g.current_amount)/parseFloat(g.target_amount)*100);
            return(<div className="goal-row" key={g.id}>
              <div className="goal-icon" style={{background:g.color+'22',color:g.color}}>{g.icon}</div>
              <div className="goal-info">
                <div className="goal-name">{g.name}</div>
                <div className="goal-meta">{fmt(g.current_amount)} of {fmt(g.target_amount)}{g.target_date&&<> &middot; {new Date(g.target_date).toLocaleDateString('en-US',{month:'short',year:'numeric'})}</>}</div>
                <div className="goal-track"><div className="goal-fill" style={{width:pct+'%',background:g.color}}/></div>
              </div>
              <span className="goal-pct" style={{color:g.color}}>{pct}%</span>
            </div>);
          })}</div>
        </Panel>

        {/* Bills */}
        <Panel title="Upcoming Bills" tag="Next 30 days">
          <div className="bills-grid">{upcoming_bills.slice(0,6).map(b=>(
            <div className="bill-card" key={b.id}>
              <div className="bill-icon-sm">{b.icon}</div>
              <div className="bill-info"><div className="bill-name">{b.name}</div><div className="bill-due">Due {new Date(b.due_date).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div></div>
              <div className="bill-amount">{fmtFull(b.amount)}</div>
            </div>
          ))}</div>
        </Panel>

        {/* Transactions */}
        <Panel title="Recent Transactions" tag="View all">
          <div className="tx-list">{recent_transactions.slice(0,6).map(tx=>(
            <div className="tx-row" key={tx.id}>
              <div className="tx-icon" style={{background:tx.type==='income'?'var(--accent-dim)':'var(--danger-dim)'}}>{tx.category_icon||'💳'}</div>
              <div className="tx-details"><div className="tx-name">{tx.description}</div><div className="tx-cat">{tx.category_name||'Uncategorized'}</div></div>
              <div className="tx-right">
                <div className={'tx-amount '+tx.type}>{tx.type==='income'?'+':'-'}{fmtFull(tx.amount)}</div>
                <div className="tx-date">{new Date(tx.date).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>
              </div>
            </div>
          ))}</div>
        </Panel>

        {/* Investments */}
        <Panel title="Investments" tag={fmt(summary.total_investments)+' total'}>
          <div className="inv-list">{investments.map(inv=>(
            <div className="inv-row" key={inv.id}>
              <div className="inv-ticker">{inv.ticker}</div>
              <div className="inv-info"><div className="inv-name">{inv.name}</div><div className="inv-shares">{parseFloat(inv.shares)} shares</div></div>
              <div className="inv-right">
                <div className="inv-price">{fmtFull(inv.market_value)}</div>
                <div className={'inv-change '+(parseFloat(inv.gain_pct)>=0?'up':'down')}>{parseFloat(inv.gain_pct)>=0?<ChevronUp size={12}/>:<ChevronDown size={12}/>}{Math.abs(parseFloat(inv.gain_pct))}%</div>
              </div>
            </div>
          ))}</div>
        </Panel>

        {/* Net Worth Trend */}
        <Panel title="Net Worth Trend" tag="12 months" className="panel-full">
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={data.net_worth_history}>
              <defs><linearGradient id="nwG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.3}/><stop offset="100%" stopColor="#34d399" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="snapshot_date" axisLine={false} tickLine={false} tick={{fill:'#64748b',fontSize:11}} tickFormatter={d=>new Date(d).toLocaleDateString('en-US',{month:'short'})}/>
              <YAxis hide/>
              <Tooltip contentStyle={{background:'#1a2035',border:'1px solid rgba(255,255,255,0.1)',borderRadius:10,fontSize:13}} formatter={v=>fmtFull(v)} labelFormatter={d=>new Date(d).toLocaleDateString('en-US',{month:'long',year:'numeric'})}/>
              <Area type="monotone" dataKey="net_worth" stroke="#34d399" strokeWidth={2} fill="url(#nwG)"/>
            </AreaChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      {/* Add Transaction Modal */}
      <Modal isOpen={showAddTx} onClose={()=>setShowAddTx(false)} title="Add Transaction">
        <form onSubmit={handleAddTx}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-select" value={txForm.type} onChange={e=>setTxForm({...txForm,type:e.target.value})}>
                <option value="expense">Expense</option><option value="income">Income</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Amount</label>
              <input className="form-input" type="number" step="0.01" placeholder="0.00" required value={txForm.amount} onChange={e=>setTxForm({...txForm,amount:e.target.value})}/>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" placeholder="e.g. Grocery shopping" required value={txForm.description} onChange={e=>setTxForm({...txForm,description:e.target.value})}/>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-select" value={txForm.category_id} onChange={e=>setTxForm({...txForm,category_id:e.target.value})}>
                <option value="">Select...</option>
                {categories.filter(c=>c.type===txForm.type).map(c=><option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Account</label>
              <select className="form-select" required value={txForm.account_id} onChange={e=>setTxForm({...txForm,account_id:e.target.value})}>
                <option value="">Select...</option>
                {accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Date</label>
            <input className="form-input" type="date" value={txForm.date} onChange={e=>setTxForm({...txForm,date:e.target.value})}/>
          </div>
          <button type="submit" className="btn btn-accent btn-full" style={{marginTop:8}}><Plus size={16}/>Add Transaction</button>
        </form>
      </Modal>
    </div>
  );
}
