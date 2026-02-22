import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import './StatCard.css';

export default function StatCard({ label, value, change, changeLabel, isPositive, color, changeColor, delay = 0 }) {
  return (
    <div className="stat-card" style={{ animationDelay: `${delay}ms` }}>
      <div className="stat-accent-line" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {changeLabel && (
        <div className={`stat-change ${isPositive ? 'up' : 'down'}`} style={changeColor ? { color: changeColor } : undefined}>
          {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          <span>{changeLabel}</span>
        </div>
      )}
    </div>
  );
}
