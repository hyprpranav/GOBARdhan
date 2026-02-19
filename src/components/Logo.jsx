import React from 'react';

/**
 * GOBARdhan logo with the 'A' replaced by a leaf/flame SVG.
 * Funky, vibrant, and unique.
 */
export default function Logo({ size = '2.5rem', className = '' }) {
  const leafSvg = (
    <svg
      viewBox="0 0 40 60"
      style={{
        height: '1.1em',
        display: 'inline-block',
        verticalAlign: 'middle',
        marginTop: '-0.15em',
        filter: 'drop-shadow(0 0 6px #7cfc00)',
      }}
    >
      {/* Leaf shape */}
      <path
        d="M20 2 C8 12, 4 30, 20 55 C36 30, 32 12, 20 2Z"
        fill="#2ecc40"
        stroke="#1a7a1a"
        strokeWidth="1.5"
      />
      {/* Leaf vein */}
      <path
        d="M20 10 L20 48"
        stroke="#1a7a1a"
        strokeWidth="1.5"
        fill="none"
      />
      {/* Side veins */}
      <path d="M20 20 L12 28 M20 28 L10 36 M20 36 L14 42" stroke="#1a7a1a" strokeWidth="1" fill="none" />
      <path d="M20 20 L28 28 M20 28 L30 36 M20 36 L26 42" stroke="#1a7a1a" strokeWidth="1" fill="none" />
      {/* Gas flame overlay on top */}
      <ellipse cx="20" cy="8" rx="5" ry="7" fill="#ff9800" opacity="0.7" />
      <ellipse cx="20" cy="6" rx="3" ry="5" fill="#ffeb3b" opacity="0.8" />
    </svg>
  );

  return (
    <span
      className={className}
      style={{
        fontFamily: "'Orbitron', monospace",
        fontSize: size,
        fontWeight: 900,
        letterSpacing: '2px',
        color: '#e0ffe0',
        textShadow: '0 0 20px rgba(124, 252, 0, 0.6), 0 0 40px rgba(46, 204, 64, 0.3)',
        userSelect: 'none',
      }}
    >
      GOB{leafSvg}Rdhan
    </span>
  );
}
