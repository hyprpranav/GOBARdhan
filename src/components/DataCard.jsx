import React from 'react';

/**
 * Data card component for the dashboard — shows label, value, unit, with icon.
 */
export default function DataCard({ label, value, unit, icon, color = '#7cfc00', warning = false }) {
  return (
    <div
      className="data-card"
      style={{
        borderColor: warning ? '#ff4444' : color,
        boxShadow: warning
          ? '0 0 20px rgba(255, 68, 68, 0.3), inset 0 0 20px rgba(255, 68, 68, 0.05)'
          : `0 0 20px ${color}22, inset 0 0 20px ${color}08`,
      }}
    >
      <div className="data-card__icon" style={{ color: warning ? '#ff4444' : color }}>
        {icon}
      </div>
      <div className="data-card__label">{label}</div>
      <div className="data-card__value" style={{ color: warning ? '#ff4444' : color }}>
        {typeof value === 'number' ? value.toFixed(1) : value}
        <span className="data-card__unit">{unit}</span>
      </div>
    </div>
  );
}
