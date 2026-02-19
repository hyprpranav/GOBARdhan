import React, { useEffect, useState } from 'react';
import './AlertOverlay.css';

/**
 * Full-screen red pulsing alert overlay.
 */
export default function AlertOverlay({ reasons = [], onDismiss }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
  }, [reasons]);

  if (!visible || reasons.length === 0) return null;

  return (
    <div className="alert-overlay" onClick={() => { setVisible(false); onDismiss?.(); }}>
      <div className="alert-overlay__content">
        <div className="alert-overlay__icon">⚠️</div>
        <h2 className="alert-overlay__title">EMERGENCY ALERT</h2>
        <div className="alert-overlay__reasons">
          {reasons.map((r, i) => (
            <p key={i} className="alert-overlay__reason">{r}</p>
          ))}
        </div>
        <p className="alert-overlay__dismiss">Tap anywhere to dismiss</p>
      </div>
    </div>
  );
}
