import React from 'react';

// Claude-style 8-point sparkle burst. `animated` spins & pulses gently.
export const ClaudeSparkle = ({ size = 14, animated = false, className = '', color }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    className={`${className} ${animated ? 'yr-sparkle-anim' : ''}`}
    style={{ color: color || 'hsl(var(--yr-accent))' }}
  >
    <g fill="currentColor">
      {/* Cardinal rays (long, thin diamonds) */}
      <path d="M16 0 L18 15 L16 16 L14 15 Z" />
      <path d="M16 32 L18 17 L16 16 L14 17 Z" />
      <path d="M0 16 L15 14 L16 16 L15 18 Z" />
      <path d="M32 16 L17 14 L16 16 L17 18 Z" />
      {/* Diagonal rays (shorter) */}
      <g opacity="0.85">
        <path d="M4 4 L13.5 13 L16 16 L13 13.5 Z" />
        <path d="M28 4 L18.5 13 L16 16 L19 13.5 Z" />
        <path d="M4 28 L13.5 19 L16 16 L13 18.5 Z" />
        <path d="M28 28 L18.5 19 L16 16 L19 18.5 Z" />
      </g>
    </g>
  </svg>
);

export default ClaudeSparkle;
