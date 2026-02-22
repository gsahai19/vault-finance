import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, ArrowLeftRight, Target, PieChart,
  TrendingUp, Home, FileText, CreditCard, Activity, User, Building2
} from 'lucide-react';
import './Sidebar.css';

const navItems = [
  { section: 'Overview', items: [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '#', icon: Activity, label: 'Analytics', disabled: true },
  ]},
  { section: 'Manage', items: [
    { to: '/transactions', icon: ArrowLeftRight, label: 'Transactions' },
    { to: '/accounts', icon: CreditCard, label: 'Accounts' },
    { to: '/budgets', icon: PieChart, label: 'Budget' },
    { to: '/goals', icon: Target, label: 'Goals' },
  ]},
  { section: 'Wealth', items: [
    { to: '/investments', icon: TrendingUp, label: 'Investments' },
    { to: '/properties', icon: Building2, label: 'Properties' },
    { to: '/retirement', icon: Home, label: 'Retirement' },
    { to: '/tax', icon: FileText, label: 'Tax Planner' },
  ]},
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">V</div>
        <span className="logo-text">Vault</span>
      </div>
      <div className="logo-sub">Finance</div>

      <nav className="sidebar-nav">
        {navItems.map(section => (
          <div key={section.section}>
            <div className="nav-section-label">{section.section}</div>
            {section.items.map(item => (
              <NavLink
                key={item.label}
                to={item.to}
                className={({ isActive }) =>
                  `nav-item ${isActive && item.to !== '#' ? 'active' : ''} ${item.disabled ? 'disabled' : ''}`
                }
                end={item.to === '/'}
              >
                <item.icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-spacer" />

      <div className="user-card">
        <div className="user-avatar">
          <User size={16} />
        </div>
        <div>
          <div className="user-name">Alex Johnson</div>
          <div className="user-email">alex@email.com</div>
        </div>
      </div>
    </aside>
  );
}
