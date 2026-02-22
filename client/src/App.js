import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Goals from './pages/Goals';
import Budgets from './pages/Budgets';
import Investments from './pages/Investments';
import Retirement from './pages/Retirement';
import TaxPlanner from './pages/TaxPlanner';
import Accounts from './pages/Accounts';
import Properties from './pages/Properties';
import './App.css';

function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/investments" element={<Investments />} />
          <Route path="/retirement" element={<Retirement />} />
          <Route path="/tax" element={<TaxPlanner />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/properties" element={<Properties />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
