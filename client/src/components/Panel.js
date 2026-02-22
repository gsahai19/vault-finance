import React from 'react';
import './Panel.css';

export default function Panel({ title, tag, children, className = '', style }) {
  return (
    <div className={`panel ${className}`} style={style}>
      {title && (
        <div className="panel-header">
          <h3 className="panel-title">{title}</h3>
          {tag && <span className="panel-tag">{tag}</span>}
        </div>
      )}
      {children}
    </div>
  );
}
